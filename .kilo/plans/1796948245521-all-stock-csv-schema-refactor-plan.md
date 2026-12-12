# Plan: `all-stock.csv` as catalog source — schema refactor to Product + Variants

## Goal

Make `lib/all-stock.csv` (3,469 lines, gitignored) the source of the whole catalog via a
seed/import into Postgres, and refactor the Prisma schema from the current flat `Product`
(p1..p62 photos + 6 curated lens-care rows) to **Product (grouped by Barcode) + ProductVariant
(one sellable row per CSV line)**, with full variant purchase flow and full admin variant CRUD.

## Verified current state (evidence)

| Fact | Evidence |
|---|---|
| CSV: 3,463 data rows (lines 2–3463) + blank line + 5 footer rows (`Total Sales,undefined`…) | `lib/all-stock.csv:1-3469` |
| Header: `ID,Sup. Ref.,Barcode,Description,Size,Color,T. Color,Final Cost,Price,Profit,Profit Margin,Material,Sph,Cyl,Qty,` (trailing empty col) | `lib/all-stock.csv:1` |
| Rows are variants: same Barcode repeats w/ different Size/Color/prescription (`00MP1` +1.00/+1.50/+2.00/+3.00/+3.50, lines 2009–2013); exact dupe `18860218 -4.50sph` twice (3013–3014, Qty 12+6); most frames Qty 0/1 | CSV samples |
| Mixed kinds, no type column: frames/readers (`Male Code::Black`, Size `55/15`), Sph/Cyl rows (`-4.00-0.75`, line 3000), `…sph` rows (3006+), `15ml` solutions (3462–3463) | CSV samples |
| Dirty values: `Material=None`, `Size=UNKNOWN`, `T. Color=Unknown`, lowercase brands (`female Code::tiger`), `T. Color` values like `C1`, `18-229R4`, `Unknown` | CSV samples |
| CSV is untracked (`?? lib/all-stock.csv`); not in `.gitignore` yet | `git status --short` |
| Current Product (flat): `id` is PK, cents money, `material/lensSpec/lensType/packSize/expiresAt/stockQty/isActive/isFeatured/isNew/sortOrder/images/specs`; no barcode/supplier/cost/size/color/Sph/Cyl | `prisma/schema.prisma:92-117` |
| Runtime catalog is DB-primary, static fallback only when DB unconfigured/empty | `lib/catalog.ts:110-144` |
| Seed today: frames ← `lib/real-products.json`, lens care ← `lib/lensCare.ts`, CSV only best-effort stock/material via naive `split(",")` + SKU-token regex | `prisma/seed.ts:32-56,70-146` |
| Photo pipeline: `scripts/generate-products.mjs` (predev/prebuild hooks) scans `public/products pics/imgs/pN/*` → `lib/real-products.json`; some JSON name tokens match CSV barcodes (`GS5865` CSV:528, `G5981` :532, `GS5869` :543) | `scripts/generate-products.mjs`, `package.json:6-12` |
| Purchase is product-level: no variant picker (`components/ProductPurchase.tsx`), cart keyed by `product.id`, localStorage `velora.cart.v1` (`components/CartProvider.tsx:41,101-124`), admin order decrements `Product.stockQty` (`lib/admin/actions.ts:153-158`) | as cited |
| Legacy refs: `OrderItem.productId` (SetNull) + snapshots, `StoreSettings.heroFeaturedIds`, `/products/pN` URLs | `prisma/schema.prisma:142-163` |

## Decisions (locked with user)

1. **Granularity:** Product + `ProductVariant`. Barcode defines the Product; Barcode + variant
   attributes define the unique variant row.
2. **Scope:** All kinds from CSV (heuristic classification); curated `lib/lensCare.ts` (6 items,
   expiry, LensType/packSize) retained as manually-managed Products.
3. **Grouping key:** normalized Barcode (trim, case-insensitive) only. Exact-duplicate variant
   keys merged, Qty summed (reported). Cross-supplier barcode collisions accepted, listed in
   the import report.
4. **Images:** match `p1..p62` photos to CSV Products by barcode token in the JSON name
   (`G5981/S` → `G5981`); everything else uses existing placeholder art.
5. **Fields persisted:** all operational CSV fields incl. `finalCostCents` (admin-only, never in
   storefront DTOs); Profit/Margin computed on the fly, never stored.
6. **Purchase:** full variant selection end-to-end (detail picker, variant-keyed cart, variant
   stock decrement, order snapshots).
7. **Import:** CSV → seed/import into DB only. Never read at runtime (it is gitignored, absent
   on Vercel/CI). Every environment must run the seed against its own `DATABASE_URL`.
8. **Existing data:** clean reseed — wipe Product/Variant tables, reseed from CSV + lensCare.
   Manual admin edits are lost; OrderItems keep snapshots, `productId → null`; `heroFeaturedIds`
   reset to first 6 matched/active frames; old `/products/pN` URLs 404 (accepted).
9. **Admin:** full variant CRUD (nested editor in `ProductFormModal`).
10. **Naming/pricing/visibility defaults:**
    - Name: matched JSON name if barcode-token match, else synthesized
      (`Male AJ3031`, `-4.00/-0.75 100370004000075`).
    - Price: CSV `Price` per variant; card price = lowest purchasable variant; `compareAt` only
      from matched JSON rows.
    - Visibility: variant purchasable iff `isActive && stockQty > 0`; Product imported
      `isActive=false` when all variants Qty=0 (admin can reactivate).
    - Kind: Sph/Cyl populated or `Nsph`-style Description → `LENSES`; `Nml` Description →
      `SOLUTIONS`; else `FRAMES` (readers incl. `Male +3.50 Code::…` stay FRAMES).

## Target schema (`prisma/schema.prisma`)

Keep `User/Account/Session/VerificationToken/Order/StoreSettings` unchanged except `OrderItem`
(gains variant ref + snapshots, below). Replace/augment `Product`:

```prisma
model Product {
  id                  String   @id                 // new slug ids from barcode, e.g. "aj3031"; lensCare keeps "lens-…"
  barcode             String?  @unique             // normalized (upper, trimmed); null for curated lensCare
  name                String                       // JSON-matched or synthesized (Decision 10)
  kind                ProductKind @default(FRAMES) // heuristic classification, admin-editable
  material            String?                      // normalized: "None"/"UNKNOWN" → null
  description         String?
  compareAtPriceCents Int?                         // product-level, only from matched JSON rows
  priceCents          Int                          // DENORMALIZED: min purchasable variant price (maintained, see invariant)
  stockQty            Int      @default(0)         // DENORMALIZED: sum of active variant stock (maintained)
  lensType            LensType?                    // curated lensCare only; CSV lenses null
  packSize            String?                      // curated lensCare only
  expiresAt           DateTime?                    // curated lensCare only
  isActive            Boolean  @default(true)
  isFeatured          Boolean  @default(false)
  isNew               Boolean  @default(false)
  sortOrder           Int      @default(0)
  images              String[]
  specs               String[]
  createdAt/updatedAt
  variants            ProductVariant[]
  orderItems          OrderItem[]

  @@index([kind, isActive]) @@index([isFeatured])
}

model ProductVariant {
  id             String   @id @default(cuid())
  productId      String
  product        Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  csvId          String?  @unique   // CSV `ID` (IT-xxxxxx), traceability; null for curated/admin-created
  supplierRef    String?            // CSV `Sup. Ref.`
  variantKey     String             // normalized join of size|colorHex|tintCode|sph|cyl|descriptionNormalized
  description    String?            // raw Description (diopter text preserved, e.g. "Male +3.50 Code::Black")
  audience       String?            // parsed prefix: Male/Female/Unisex (+ "P" variant kept verbatim)
  colorLabel     String?            // parsed after "::", trimmed
  size           String?            // "UNKNOWN" → null
  colorHex       String?            // validated #rrggbb else null (+report)
  tintCode       String?            // `T. Color`; "Unknown" → null
  sph            Decimal? @db.Decimal(6,2)
  cyl            Decimal? @db.Decimal(6,2)
  finalCostCents Int                // CSV `Final Cost` — ADMIN ONLY
  priceCents     Int                // CSV `Price`
  stockQty       Int      @default(0)
  trackStock     Boolean  @default(true)  // false only for curated lensCare default variants (see §4)
  isActive       Boolean  @default(true)
  sortOrder      Int      @default(0)
  createdAt/updatedAt

  orderItems     OrderItem[]

  @@unique([productId, variantKey])
  @@index([productId, isActive]) @@index([stockQty])
}
```

`OrderItem` additions: `variantId String?` (FK → ProductVariant, `onDelete: SetNull`),
`variantSnapshot String?` (human label: size/color/Sph-Cyl/diopter at purchase),
`barcodeSnapshot String?`, `costCentsSnapshot Int?` (margin reporting). Existing
`nameSnapshot/skuSnapshot/kindSnapshot/unitPriceCents` unchanged semantics;
`skuSnapshot` becomes variant `csvId ?? barcode ?? productId`.

**Denormalization invariant:** `Product.priceCents/stockQty` are derived caches only.
Single helper `syncProductDerived(productId, tx)` recomputes
`priceCents = min(priceCents of active purchasable variants)` (fallback: min active variant,
else 0) and `stockQty = sum(active variant stockQty)`; called after every import, variant CRUD,
stock edit, and order create. All admin low-stock/overview queries keep using the cache.

## Implementation steps (ordered)

### 1. Gitignore first
- Add `/lib/all-stock.csv` to `.gitignore` (with comment: local import source, never deployed;
  seed requires it locally).
- Verify: `git check-ignore lib/all-stock.csv` hits; `git status --short` no longer lists it;
  `git ls-files lib/all-stock.csv` empty (it is untracked today — no `git rm --cached` needed).

### 2. Pure CSV parser + classifier (`lib/import/stockCsv.ts`, new)
No DB, no `fs` in the core (path passed in) so it is unit-testable later.
- RFC4180-ish parser (quoted fields, escaped quotes, CRLF) — replace the naive `split(",")`
  approach in `seed.ts:40`. Map columns **by header name** (note trailing empty column).
- Skip: blank rows, footer rows (empty `ID` or `ID` starting `Total`), rows with empty Barcode.
- Normalize: `Material` `None|UNKNOWN`→null; `Size` `UNKNOWN`→null; `T. Color` `Unknown`→null;
  `Color` lowercased, validated `#rrggbb` else null; money strings → cents via decimal-string
  parsing (no float), `Qty` int ≥0 else 0+report; `Sph/Cyl` → Decimal(6,2) else null.
- Parse Description: `audience` = text before ` Code::` (keep `Male P` verbatim); `colorLabel`
  = text after `::`; diopter-only descriptions (`-4.00-0.75`, `-2.75sph`) stay raw in
  `description` with sph/cyl from columns where present.
- Classify kind (Decision 10) per row; a Barcode spanning kinds → majority/first + report entry,
  admin-fixable.
- Group by normalized Barcode → Product draft; group by `variantKey` within Product →
  merge exact dupes (Qty summed, count reported, e.g. `18860218`).
- Return `{ products, variants[] per product, report }` —
  report prints: rows in/out, skipped, distinct barcodes, variants, merged dupes, kind counts,
  Qty=0 variants/products, invalid hex/money rows, matched-photo count, cross-kind barcodes.

### 3. Prisma schema + migration
- Apply target schema above; `pnpm db:migrate` (name it e.g. `product_variants_from_csv`).
- Regenerate client (`prisma generate`, already `postinstall`).

### 4. Rewrite seed/import (`prisma/seed.ts`)
- Fail loud if `lib/all-stock.csv` missing (message: local-only source, see `.gitignore` note).
- Read `lib/real-products.json` **only** as match input: normalized last token of `name`
  (`ACETATE G5981/S`→`G5981`) → `{ images, name, compareAtPrice }` keyed by barcode.
  (Clean-reseed Decision 8: no DB merge logic.)
- Clean reseed in one transaction: delete all `ProductVariant`, then all `Product`
  (OrderItems survive via snapshots/SetNull) → insert CSV products+variants (Product
  `isActive=false` iff all variants Qty=0; `sortOrder` = first-appearance order) →
  insert the 6 curated `LENS_CARE_PRODUCTS` (keep ids `lens-*`, each with one default variant:
  `trackStock=false, stockQty=0, priceCents` from the curated price — so lens-care purchasability
  does not regress to “out of stock” before an admin restocks; flagged in report) →
  `StoreSettings` upsert: `heroFeaturedIds` = first 6 photo-matched active frames.
- Log the parser report + final DB counts (products by kind, variants, purchasable products).

### 5. Catalog + storefront types (`lib/products.ts`, `lib/catalog.ts`)
- `lib/products.ts`: add `ProductVariantView { id, label, size?, colorHex?, tintCode?, sph?,
  cyl?, description?, price, stockQty, purchasable, isDefault }`; extend `Product` with
  `barcode?, variants?, minPrice?/priceRange?` (keep `price` = denormalized min for compat).
- `lib/catalog.ts`: DB query includes `variants` (active first, purchasable first);
  `mapDbProduct` builds variant views, label from size/color/Sph/Cyl/diopter;
  `meta` = `material · size · colorLabel` (frames) / `Sph … · Cyl …` (lenses) / curated meta
  (lensCare). Static fallback: lensCare only (drop `REAL_PRODUCTS` from fallback — DB-empty
  builds before first seed show lens care only; documented consequence of Decision 7).
- `ProductsExplorer`: search index += barcode + variant labels; category counts unchanged.
- `app/(storefront)/new-arrivals/page.tsx`, `about/page.tsx`: replace direct `REAL_PRODUCTS`
  imports with `getCatalog()` (slice/counts derived from catalog).
- `generateStaticParams` (`products/[id]/page.tsx:19-22`): keep, but note build-time cost with
  ~thousands of products — verify `pnpm build` duration on seeded DB; if excessive, switch
  detail route to dynamic rendering (separate follow-up, out of scope unless build breaks).

### 6. Purchase flow (full variant selection)
- `ProductPurchase.tsx`: variant picker (buttons/select grouped by size → color → Sph/Cyl →
  diopter description), required selection, defaults to first purchasable variant;
  qty capped at `stockQty` when `trackStock`, disabled with “Out of stock” when none purchasable.
- `AddToCartButton`/`QuickViewModal`/`ShowMoreButton`: pass selected variant; on `ProductCard`
  (multiple variants) direct-Add becomes “Select options” linking to detail; single-variant
  products keep direct add.
- `CartProvider.tsx`: storage key `velora.cart.v2`, line key = `variantId` (fallback productId
  for curated/trackStock=false lines), line carries `variantLabel`, price from variant;
  v1 carts discarded on hydrate (accepted, Decision 8).
- `CartDrawer.tsx`: show variant label per line.

### 7. Admin (queries/actions/UI)
- `lib/admin/queries.ts`: `VariantDto` (incl. `finalCostCents`, margin computed server-side);
  `ProductDto` += `barcode, variantCount, totalStock, minPriceCents`; search += barcode/csvId.
  Storefront DTOs must never include cost (assert in `lib/catalog.ts` mapping).
- `lib/admin/actions.ts`: `ProductInput` += `variants: VariantInput[]` (create/update in one
  transaction, `variantKey` recomputed server-side, uniqueness validated);
  `validateProduct` += hex format, Sph/Cyl numeric range −15..+15, ≥1 variant, price ≥0,
  stock ≥0; kind/lensCare expiry rules unchanged. `updateProductStock` operates on a variant.
  `createOrder`: lines are `{ variantId, quantity }` (productId derived), price/stock from
  variant, decrement variant stock inside tx, write snapshots incl. cost, then
  `syncProductDerived` for each touched product. `toggleProductActive` unchanged (product-level).
- `components/admin/ProductFormModal.tsx`: nested variant editor (add/remove rows:
  size, colorHex+tintCode, sph/cyl, description, price, cost, stock, active, trackStock);
  curated lensCare mode shows single default-variant fields.
- `components/admin/ProductTable.tsx`: columns += Barcode, Variants count, Total stock;
  price column shows min variant price.
- `components/admin/OrderFormModal.tsx`: per line, product select → variant select
  (label + price + stock), line total from variant price.
- `prisma/seed-demo.ts`: create lines via a default/clamped variant of each product
  (skip products with no purchasable variant; keep VL-9xxx reset behavior).

### 8. Remove legacy pipeline
- Delete `scripts/generate-products.mjs`; remove `predev`/`prebuild` hooks and
  `generate:products` from `package.json` (CSV seed replaces photo generation).
- After step 5 consumers migrated: delete `lib/realProducts.ts`.
- Keep `lib/real-products.json` tracked & frozen as seed match input (images/names/compareAt);
  add a comment/header note in `prisma/seed.ts`. Keep `public/products pics/imgs/` untouched.
- Update `README.md` seed section: catalog now requires running `pnpm db:seed` with
  `lib/all-stock.csv` present locally (per environment).

## Validation

1. `git check-ignore lib/all-stock.csv` passes; file absent from `git status`.
2. Parser report reconciles: 3,463 data rows in = variants inserted + merged dupes + skipped
   (footer/blank/invalid listed); distinct-barcode count printed; spot-check `00MP1`
   (1 product, 5 variants), `18860218` (merged Qty 18), `-4.00-0.75` row (LENSES, sph/cyl set),
   `15ml` rows (SOLUTIONS), `GS5865/G5981` (photo+JSON name matched).
3. Scratch DB: `pnpm db:migrate` then `pnpm db:seed` twice — second run idempotent-clean
   (same counts, no dupes); `Product.priceCents/stockQty` match recomputation from variants.
4. `pnpm db:seed:demo` runs; admin dashboard/orders render with variant snapshots.
5. Storefront smoke: home/`/products` render <next build> with seeded DB, filters/search by
   barcode work, detail page variant picker → cart (v2 key) → drawer totals correct;
   Qty=0-only products absent from storefront, present in admin.
6. `pnpm lint`, `tsc --noEmit` (via build), `pnpm build` pass.
7. Negative: seed with CSV temporarily renamed → clear failure, DB untouched (transaction).

## Rollout

1. Backup production DB. Deploy migration (`prisma migrate deploy`).
2. Run `pnpm db:seed` **from a machine that has `lib/all-stock.csv`** with production
   `DATABASE_URL` (cannot run inside Vercel build — file is gitignored by design).
3. Verify counts + storefront, then revalidate catalog (`revalidateTag("catalog")` via any
   admin save, or redeploy).

## Risks / accepted consequences

- Barcode collisions across suppliers/groups collapse into one Product (Decision 3) — report
  lists them; admin can split manually.
- Kind classification is heuristic (no type column) — misclassified rows are admin-editable;
  report surfaces ambiguous descriptions.
- Most CSV products have no photo → placeholder art; only token-matched p1..p62 get photos.
- Old `/products/pN` URLs and v1 carts break (clean reseed, Decision 8).
- Thousands of products → `generateStaticParams` build cost; monitor in validation step 6.
- `Price`/`Final Cost` assumed USD-major units → cents, consistent with existing `$` display.
