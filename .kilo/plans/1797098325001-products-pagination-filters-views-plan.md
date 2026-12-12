# Plan: Server pagination, filtering, grid/list views — storefront + admin products

## Goal

Replace client-side “Load more” on the shop with proper server-side pagination,
add filtering, and add grid/list views with a per-page selector. The same
shared explorer powers every full listing page, and the admin product
catalogs get the same pagination/filtering/view treatment.

1. **Pagination instead of Load more** — numbered, windowed pager as links.
2. **Filtering** — category, search, sort (existing) plus price range,
   in-stock, on-sale, expiring-soon, material (frames), lens type
   (lenses/solutions), shown in a sidebar (desktop) / drawer (mobile).
3. **Grid/list views + per-page choice** — 12 / 24 / 48 per page, URL-driven.
4. **Shared everywhere** — one explorer component + shared pagination
   helpers used by `/products`, `/new-arrivals`, and the admin product
   catalogs. Home marketing sections and the product-page related rail
   stay curated grids (see Decisions).

## Current state (verified)

- `app/(storefront)/products/page.tsx` passes the full catalog
  (`getCatalog().all`) to client `components/ProductsExplorer.tsx`, which
  does category/search/sort filtering in `useState` and incremental
  “Load more” (`visible`, `PAGE_SIZE = 12`). No URL state.
- `lib/catalog.ts#getCatalog` is `"use cache"` (hourly, `catalog` tag),
  DB-primary with a static `LENS_CARE_PRODUCTS` fallback when the DB is
  unconfigured/unreachable. `mapDbProduct` collapses `material/lensSpec/
  lensType/packSize` into the `meta` string and drops `isFeatured/isNew`.
- Storefront `Product` DTO (`lib/products.ts`): `id, name, price,
  compareAtPrice?, description, tint?, image?, images?, kind?, expiresAt?,
  meta?, specs?, expiringSoon?, barcode?, variants?, minPrice?, maxPrice?,
  stockQty?`. No material/lensType/packSize/isNew/isFeatured fields.
- `components/ProductCard.tsx` is grid-only (server component; Add/Select +
  ShowMore client buttons). Used by home, `/new-arrivals`, related rail.
- `components/icons.tsx` has `GridIcon` but no list icon.
- `/new-arrivals` currently shows last 8 frames reversed
  (`frames.slice(-8).reverse()`), badge “New” — **not** driven by `isNew`
  (seed sets `isNew=false` everywhere; switching it to `isNew=true`
  filtering would render an empty page).
- Admin: `app/admin/products/{frames,lens-care}/page.tsx` already use
  server `searchParams` (`Promise<...>`, Next 16 pattern) + `?q=` GET
  search forms; lens-care adds `?expiry=` segmented links. Data via
  `lib/admin/queries.ts#getProducts(group, {q, expiry})` →
  `components/admin/ProductTable.tsx` (client table with Active switch +
  `ProductFormModal` edit/create). No pagination today; full filtered
  list is rendered. Admin expiry uses a 180-day window
  (`EXPIRY_WARNING_DAYS`); storefront “Expires soon” uses 60 days
  (`lib/products.ts#isExpiringSoon`) — keep both, do not unify.
- No test runner in `package.json` (scripts: dev/build/start/lint only).
  Per `AGENTS.md`, verify Next 16 APIs (`searchParams` as Promise,
  `connection()`/`instant`, `cacheLife`) against
  `node_modules/next/dist/docs/` before coding.

## Decisions (locked)

| # | Decision | Choice |
|---|----------|--------|
| D1 | Architecture | **Server-side**: pages read `searchParams`, Prisma does filter/sort/`skip`+`take`. No full-catalog client payload for listing pages. |
| D2 | Filter scope | Core (price range, in-stock-only, on-sale-only) **+ kind-aware facets**: material (frames), lensType (lenses/solutions), expiring-soon (lenses/solutions). No variant-level facets (size/color/tint/sph/cyl) in v1. |
| D3 | Views + per-page | Per-page **12 / 24 / 48**; storefront default grid, admin default table; state **URL-only** (`?view=&perPage=`), omitted from URL at defaults, no localStorage. |
| D4 | Filter layout | Desktop sticky left sidebar; mobile Filters button + drawer. When category=All, both Material and Lens type groups show (AND across groups, OR within a group — selecting a lensType implicitly excludes frames). |
| D5 | Pagination UX | Windowed numbered pager (`1 … 9 10 11 … last`, Prev/Next, `aria-current`, disabled states) as `<Link>`s preserving all other params; “Showing X–Y of Z”; any filter/search/sort/perPage/category change resets `page=1`; invalid `page/perPage/view` values clamped server-side silently (no redirect loops); storefront pager anchors scroll to results top. |
| D6 | Scope | Shared explorer on **`/products` + `/new-arrivals`**; **admin product catalogs** too (below). Home sections (offers/collection/lens-care counts) and related rail keep curated `ProductCard` grids — they reuse the cards/helpers but get no pager/filter chrome. Orders/customers/offers/dashboard unchanged. |
| D7 | Admin | `/admin/products/frames` + `/admin/products/lens-care`: server pagination, keep `?q=` + lens-care `?expiry=`; add status (all/active/inactive), stock (all/in-stock/low/out), on-sale, material (frames), lensType (lens-care); Table/Grid toggle (`?view=table\|grid`, default table, still the editing surface — grid cards keep Active switch + Edit → same modal). Admin default per-page 24 (options still 12/24/48; defaults omitted from URL per surface). No admin price-range filter in v1. |

## URL contract (single source of truth)

All listing state lives in search params. Comma-separated multi-values,
allowlist-validated; unknown/invalid values fall back to defaults.

| Param | Values | Default (omitted) |
|-------|--------|-------------------|
| `page` | ≥1 int | `1` |
| `perPage` | `12\|24\|48` (admin default 24) | `12` storefront / `24` admin |
| `view` | storefront `grid\|list`; admin `table\|grid` | `grid` / `table` |
| `category` | `all\|frames\|lenses\|solutions` (storefront only; admin pages are already group-scoped) | `all` |
| `q` | search text | — |
| `sort` | `featured\|name-asc\|name-desc\|price-asc\|price-desc` | `featured` (catalog order) |
| `minPrice` / `maxPrice` | USD dollars, ≥0, min≤max else ignore/clamp | — |
| `inStock=1`, `onSale=1`, `expiringSoon=1` | toggles (storefront) | off |
| `material` | comma list of distinct DB materials (storefront frames facet; admin frames) | none |
| `lensType` | comma list of `DAILY,MONTHLY,TORIC,MULTIPURPOSE,SALINE,DROPS` | none |
| `status` | `all\|active\|inactive` (admin only) | `all` |
| `stock` | `all\|in\|low\|out` (admin only; low = 1..`LOW_STOCK_THRESHOLD`) | `all` |

Helpers (`lib/pagination.ts`, pure + server-safe): `parsePageParams(raw,
{defaults})` → clamped `{page, perPage, view, ...}`; `pageWindow(page,
totalPages)` → windowed list with ellipses; `buildHref(basePath, params,
overrides)` preserving params and dropping defaults/`page=1` resets;
`showingRange(page, perPage, total)`.

## Query layer

### Storefront — new `lib/shop/query.ts` (server-only)

`queryProducts(params, preset?)` returns
`{ items: Product[], total, page, perPage, totalPages, categoryCounts,
facets: { materials: {value,count}[], lensTypes: {value,count}[] },
priceBounds? }`.

- **Prisma path** (DB configured): single `where` combining — `isActive`,
  expiry visibility (frames always; lenses/solutions `expiresAt` null or
  ≥ start of current UTC day, matching `isExpired` end-of-day semantics —
  verify stored time component in seed), category/`kind`, price range on
  `priceCents` (dollars ×100, rounded), on-sale
  (`compareAtPriceCents > priceCents`, non-null), in-stock (product
  `stockQty > 0` OR exists active variant with `!trackStock || stockQty>0`),
  expiring-soon (storefront 60-day window), `material in […]`,
  `lensType in […]`, search `OR` contains-insensitive over `name, barcode,
  description, material, lensSpec, packSize, specs (array contains),
  variant label fields (description/colorLabel/tintCode/size/csvId)` —
  mirroring today's client search fields as closely as Prisma allows.
  `orderBy` per sort (`featured` = `sortOrder asc, id asc` as today;
  name/price map to columns; note DB name collation may differ slightly
  from today's JS `localeCompare` numeric — acceptable). `count` +
  `findMany(skip, take)` in one transaction/`Promise.all`; category +
  facet counts computed with all filters **except their own group**
  (one extra `groupBy`/count query per group); distinct materials via
  `groupBy material where kind=FRAMES, material != null` (trim, drop
  empty/`UNKNOWN`).
- **Static fallback** (DB unconfigured/unreachable, mirroring
  `getCatalog` warn-and-fallback): run the same semantics in-memory over
  `getCatalog().all` via a pure DTO filter function (also used for
  counts/facets). Static catalog has lens-care only, so material facet is
  empty and lensType is derived from `meta` (see DTO step). Builds
  without a DB must still render.
- Map rows with the existing `mapDbProduct` logic (move/reuse, don’t
  duplicate): extend it to also emit the new DTO fields below. Cost fields
  (`finalCostCents`) must never reach this DTO (existing rule).
- Presets: `queryProducts` accepts a locked preset — `new-arrivals`:
  `kind=FRAMES` forced, default sort = catalog order **descending**
  (`sortOrder desc, id desc`, generalizing today's `slice(-8).reverse()`;
  do **not** filter on `isNew` — it is false on all seeded data), category
  control hidden/locked, other filters (q/price/stock/sale/material) and
  view/perPage/page still work. `/products`: no preset (category filter
  active).

### DTO extension — `lib/products.ts` + `lib/catalog.ts`

Add optional `material?, lensSpec?, lensType? (string union or Prisma enum
label value), packSize?, isFeatured?, isNew?` to `Product`. Populate in
`mapDbProduct` from DB columns. In `staticCatalog`, derive `lensType`/
`packSize` from `meta` (`"Daily · 30 lenses"`) with a small pure parser so
fallback facets work; frames have no static entries so material stays
absent there. Move/export the `LENS_TYPE_META` labels to
`lib/products.ts` so server components and the fallback share one map.
`getCatalog` itself stays unchanged for home/detail/related callers
(fields are additive).

### Admin — extend `lib/admin/queries.ts`

Add `getProductsPage(group, opts)` returning `{ items, total, page,
perPage, totalPages }` with Prisma `where` (group kind + q OR-clause as
today + status/stock/on-sale/material/lensType; lens-care expiry moved
into `where` using the admin 180-day `expiryState` boundaries so counts
and pages are correct — today it filters DTOs in memory after fetching
all). Keep `getProducts` as a thin compat wrapper (or migrate its
callers — grep first; overview uses internal `loadProducts`, unaffected).

## UI components

### Shared primitives (new)

- `components/Pagination.tsx` — server-rendered windowed pager (Links via
  `buildHref`; props: `page, totalPages, basePath, params, anchorId?`).
  Storefront passes `anchorId="shop-results"` so page changes scroll to
  the results top; admin omits it. `aria-label="Pagination"`,
  `aria-current="page"`, disabled Prev/Next, ellipsis `aria-hidden`.
- Toolbar selects/toggles are links or auto-submitting forms — no client
  state except where noted:
  - View toggle: segmented `<Link>`s (Grid/List icons; admin Table/Grid),
    `aria-pressed`/`aria-current`, resets `page=1`.
  - Per-page + Sort: small client wrapper (`components/shop/
    AutoSelect.tsx` or per-feature) using `useRouter().replace` with
    current params (resetting page), wrapped in `<Suspense>` if it reads
    `useSearchParams`; label “Per page” / “Sort”.
  - Search: debounced client input (300 ms `router.replace`, page reset,
    `scroll:false`) in a `<Suspense>` client component, replacing today's
    instant search feel lost by server filtering; keep clear (×) button,
    `aria-live` result count stays server-rendered text. Fallback if
    Suspense/debounce proves fiddly in Next 16: plain GET form submit.
- `ListIcon` added to `components/icons.tsx` (rows glyph, same `base`
  props) next to existing `GridIcon`.

### Storefront explorer — refactor `components/ProductsExplorer.tsx`

Replace client filtering with server-rendered composition (page passes
the `queryProducts` result + parsed params + facet counts in):

- Layout: `lg:grid-cols-[16rem_1fr]` — sticky sidebar (desktop) + results
  column; mobile: toolbar row with Filters button opening a drawer
  (reuse the cart-drawer pattern/hook if one exists — check
  `components/CartDrawer`/`useOverlay` — with Escape/overlay close and
  scroll lock) containing the same `FilterPanel` markup (rendered once,
  CSS-hidden/shown per breakpoint, or mounted in both places with shared
  server-rendered form — pick the simpler that avoids duplicate IDs;
  `id`/`htmlFor` must be unique, prefix mobile IDs).
- `FilterPanel` (server): one GET `<form action={basePath}>` with hidden
  preserved inputs (`q, sort, view, perPage` — never `page`), controls:
  Category radios styled as today's pills (hidden on `/new-arrivals`
  preset), Price min/max number inputs (USD, step 1) + Apply, toggles
  In stock only / On sale only / Expiring soon (lenses/solutions groups;
  expiring hidden for frames-only preset), Material checkboxes (frames
  facet; shown at category=All and frames), Lens type checkboxes
  (lenses/solutions; shown at All — D4). Each facet label shows its
  server count. Submit resets to page 1 (no `page` input). “Clear all”
  link → bare `basePath` (preset keeps its locked kind).
- Toolbar (above results, `id="shop-results"`): result count
  (“N products”, `aria-live="polite"`), debounced Search, Sort select,
  View toggle, Per-page select, mobile Filters button with active-filter
  count badge. Active filter chips row (removable × links per facet/
  toggle) when any filter is on — recommended, cheap with `buildHref`.
- Results: `view=grid` → today's responsive grid (`sm:2 lg:3 xl:4`) of
  existing `ProductCard`; `view=list` → vertical stack of new
  `ProductListCard`. Empty result → today's dashed empty panel,
  server-rendered, “Clear filters” links to bare path (today's copy:
  “Nothing matches your search…” adjusted to filters).
- Below results: “Showing X–Y of Z products” + `<Pagination/>`.
  Remove the Load-more button and `visible` state entirely.
- Keep existing visual language: pill radius, `border-border/bg-surface`
  tokens, `christmas:` variants, eyebrow/uppercase tracking, focus-visible
  outlines, `ProductCard` hover/badge/price patterns. No new deps.

### List card — new `components/ProductListCard.tsx`

Horizontal sibling of `ProductCard` (same server-component rule:
interactive bits stay `AddToCartButton`/`ShowMoreButton` clients):
thumbnail left (`aspect-square` fixed/`sm:w-56`, `next/image` with
`ProductPlaceholderArt` fallback, Sale/New badge, hover zoom + “View
details” gradient as in grid), body right: name link, meta/barcode line,
expiry line (accent when `expiringSoon`), short `description` clamp-2
(list-only extra), price + compare-at strikethrough, actions row
(Add / Select options + ShowMore) aligned right/stacked on mobile
(`flex-col sm:flex-row`). Reuses `isOnOffer/defaultVariant/
hasMultipleVariants/formatPrice/formatExpiry` exactly as `ProductCard`.
Home/related keep grid `ProductCard` (D6) — list card is only used by
the shared explorer in this change.

### Admin products

- `app/admin/products/frames/page.tsx` + `lens-care/page.tsx`: extend
  `searchParams` type with `page, perPage, view, status, stock, onSale,
  material, lensType` (lens-care keeps `expiry`); parse via shared
  `parsePageParams` (admin defaults: `perPage=24`, `view=table`); fetch
  via `getProductsPage`; header count becomes filtered total (+ “matching
  “q”” copy preserved). Filter bar: keep GET search form (add hidden
  preserved params), expiry segmented links (lens-care, hrefs now built
  with `buildHref` resetting page), status/stock selects or segmented
  links, on-sale toggle link, material/lensType checkbox groups (reuse
  distinct-value queries — get them from the page query result or a
  small `getProductFacets(group)` in `lib/admin/queries.ts`), Table/Grid
  toggle links, per-page select. `<Pagination/>` under the table/grid.
- `components/admin/ProductTable.tsx`: add `view: "table" | "grid"`
  prop. Table markup unchanged. Grid: card per `ProductDto` (thumb,
  name/id, badges via existing `badgesFor`, expiry badge/date, material/
  spec or packSize/lensType, price + compare-at, stock with existing
  `stockClass`/low label, variant count, Active switch + Edit button —
  same `onToggle`/modal handlers, moved to shared row-action helpers
  inside the component, no behavior change). Grid is browse+manage, not
  storefront cards — no `ProductCard` reuse here (admin DTO carries cost
  fields for the modal; keep them server→admin-client only as today).

### Pages rewired

- `app/(storefront)/products/page.tsx`: `searchParams: Promise<...>`
  prop → `parsePageParams` → `queryProducts` → hero copy uses unfiltered
  total count (separate count query or result field) + explorer receives
  result/params/facets. Static `metadata` unchanged.
- `app/(storefront)/new-arrivals/page.tsx`: same explorer with the
  frames/latest preset (see Query layer), cards keep `badge="New"`,
  hero copy updated from “eight new silhouettes” to reflect paginated
  latest frames (total from query). “Explore all frames” footer link
  removed or kept only when it adds value — explorer supersedes it.
- Delete/replace `components/ProductsExplorer.tsx` (only importer is
  `/products` today — grep to confirm); new composition lives in
  `components/shop/` (`ShopExplorer.tsx`, `FilterPanel.tsx`,
  `Toolbar.tsx`/`SearchInput.tsx`, `AutoSelect.tsx`, mobile drawer).
- Home (`app/(storefront)/page.tsx`) + related rail
  (`app/(storefront)/products/[id]/page.tsx`): **no functional change**
  (D6) — verify they still build against additive DTO fields.

## Implementation order

1. Docs check (Next 16 `searchParams`, dynamic rendering, `Suspense`).
2. `lib/products.ts` DTO fields + lens-meta parser + label map;
   `lib/catalog.ts` mapping (DB + static) — additive only.
3. `lib/pagination.ts` pure helpers + `components/Pagination.tsx` +
   `ListIcon`.
4. `lib/shop/query.ts` (Prisma + fallback + counts/facets) unit-shaped
   pure filter for the fallback path.
5. `ProductListCard`; storefront `components/shop/*` explorer
   (FilterPanel, toolbar/search/selects, drawer, empty state).
6. Rewire `/products` + `/new-arrivals`; delete old `ProductsExplorer`.
7. Admin: `getProductsPage` + facets, both admin product pages,
   `ProductTable` grid view.
8. Lint + build + manual matrix (below); fix hydration/duplicate-ID
   issues in drawer/sidebar duplication.

## Risks / edge cases

- **Empty `/new-arrivals` regression** if `isNew` filtering creeps in —
  preset is latest-frames ordering, never `isNew` (seed = all false).
- **Static-fallback drift**: DB-off environments must still filter/page
  (lens-care only, no material facet). Test with `DATABASE_URL` unset.
- **Expiry boundary**: stored `expiresAt` time component decides the
  Prisma visibility predicate; wrong boundary hides/shows a day early.
  Also storefront 60d vs admin 180d windows must not be conflated.
- **Price semantics**: filters/sorts use product `priceCents`, not
  variant `minPrice` — products with divergent variant prices may
  sit oddly in price facets. Accepted for v1 (matches today's sort).
- **Clamped page vs URL**: `?page=99` renders last page with pager
  showing effective page (D5); breadcrumb/SEO canonical is out of scope.
  `total=0` → `totalPages` renders as single disabled pager or hidden —
  hide pager when `totalPages ≤ 1` (keep “Showing 0 of 0” copy sane).
- **Facet count queries**: exclude-own-group counts cost 2–3 extra
  queries per listing view; keep them single `groupBy`s, no N+1.
  Material values are free-text — normalize (trim, drop null/empty/
  `UNKNOWN`) or facets fragment.
- **Duplicate IDs** if FilterPanel markup renders for both sidebar and
  drawer — unique prefixes or single-DOM responsive placement.
- **Next 16 client hooks**: `useSearchParams` in client selects/search
  needs `<Suspense>`; verify against shipped docs. `ProductsExplorer`
  deletion must update the sole import; dynamic pages lose static
  prerender of `/products` (expected under D1 — metadata stays static).

## Validation

- `pnpm lint` and `pnpm build` pass (build must not require a DB).
- Manual matrix on seeded DB **and** DB-unset fallback:
  `?page=2&perPage=24&view=list`, category tabs, `q` (debounced, page
  resets), each sort, min/max price (incl. min>max), in-stock/on-sale/
  expiring-soon toggles, material + lensType multi-selects (incl.
  category=All cross-group AND), combined facets, invalid values
  (`perPage=7`, `view=x`, `page=99`, `lensType=BOGUS`) clamp sanely,
  clear-all restores bare URL, pager preserves params, list card
  Add/Select/ShowMore + expiry/sale rendering match grid card.
- `/new-arrivals`: frames only, latest-first order, badge “New”,
  filters/pager/view work, no empty-page regression.
- Home + product detail related rail unchanged visually.
- Admin frames + lens-care: table default, grid toggle, per-page
  12/24/48, q/expiry/status/stock/on-sale/material/lensType filters
  reset page, Active switch + Edit/create modal still work from both
  views, pager preserves params, counts match filtered totals.
- A11y spot-check: pager `aria-current`, toggle `aria-pressed`, drawer
  Escape-close + focus return, labelled selects, `aria-live` count.

## Out of scope

Variant-level facets (size/color/tint/sph/cyl), price presets/sliders,
admin price-range filter, orders/customers/offers pagination, home or
related-rail pager/filter chrome, infinite scroll, SEO/canonical URL
work, `localStorage` view memory (D3).
<response truncated>
