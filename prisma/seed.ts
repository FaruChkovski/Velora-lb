/**
 * Clean-reseed catalog seed (Decision 8): wipes Product/ProductVariant and
 * reseeds from `lib/all-stock.csv` (local-only import source — see the
 * `.gitignore` note; the Vercel/CI build can never run this) plus the curated
 * lens-care products in `lib/lensCare.ts`.
 *
 * `lib/real-products.json` is now FROZEN photo-match input only (images /
 * names / compare-at keyed by barcode token) — it no longer drives the
 * catalog. OrderItems survive the wipe via snapshots + ON DELETE SET NULL.
 *
 * Run per environment with that environment's DATABASE_URL:
 *   pnpm db:seed
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  PrismaClient,
  type LensType,
  type Prisma,
  type ProductKind,
} from "@prisma/client";
import { LENS_CARE_PRODUCTS } from "../lib/lensCare";
import {
  buildPhotoMap,
  parseStockCsv,
  synthesizeName,
  type PhotoMatch,
} from "../lib/import/stockCsv";

const prisma = new PrismaClient();

const FRAME_NOTES = [
  "A softly squared silhouette in polished acetate, finished with a warm gradient lens that flatters in every light.",
  "Clean lines and a rounded brow make this an easy everyday frame — light on the face, strong in profile.",
  "An oversized shape with a slim temple, balanced by smoke-tinted lenses and a hand-polished finish.",
  "A modern take on the classic wayfarer: crisp angles, a deep lens and just enough lift at the corner.",
  "Understated and architectural, with a wide acetate brow and a gradient lens that softens the sun.",
  "A rounded frame with a generous lens, made for long afternoons and slow evenings.",
  "Sculpted acetate meets a fine metal detail — a quiet frame that works with everything.",
  "A confident silhouette with a softly bevelled edge and a mirrored lens for high-glare days.",
];

function parseLensType(meta?: string): LensType | null {
  if (!meta) return null;
  const m = meta.toLowerCase();
  if (m.startsWith("daily")) return "DAILY";
  if (m.startsWith("monthly")) return "MONTHLY";
  if (m.startsWith("toric")) return "TORIC";
  if (m.startsWith("multipurpose")) return "MULTIPURPOSE";
  if (m.startsWith("saline")) return "SALINE";
  if (m.startsWith("drops")) return "DROPS";
  return null;
}

function derived(variants: Array<{ priceCents: number; stockQty: number }>) {
  const purchasable = variants.filter((v) => v.stockQty > 0);
  const pool = purchasable.length > 0 ? purchasable : variants;
  return {
    priceCents: pool.length > 0 ? Math.min(...pool.map((v) => v.priceCents)) : 0,
    stockQty: variants.reduce((s, v) => s + v.stockQty, 0),
  };
}

async function main() {
  const csvPath = join(process.cwd(), "lib/all-stock.csv");
  if (!existsSync(csvPath)) {
    throw new Error(
      "lib/all-stock.csv is missing. It is a local-only import source (gitignored, never deployed): " +
        "place it at lib/all-stock.csv on the machine running the seed, then re-run `pnpm db:seed`. " +
        "The database was not touched.",
    );
  }
  const text = readFileSync(csvPath, "utf8");
  const { products, report } = parseStockCsv(text);

  let photoRows: Array<{ id: string; name: string; compareAtPrice?: number; images: string[] }> = [];
  try {
    photoRows = JSON.parse(readFileSync(join(process.cwd(), "lib/real-products.json"), "utf8"));
  } catch {
    photoRows = [];
  }
  const photoMap = buildPhotoMap(photoRows);
  let matchedPhotos = 0;

  // Unique product ids (slug collisions across distinct barcodes get suffixes).
  const usedIds = new Set<string>();
  const uniqueId = (base: string) => {
    let id = base;
    let n = 2;
    while (usedIds.has(id)) id = `${base}-${n++}`;
    usedIds.add(id);
    return id;
  };

  type ProductRow = Prisma.ProductCreateManyInput;
  type VariantRow = Prisma.ProductVariantCreateManyInput;
  const productRows: ProductRow[] = [];
  const variantRows: VariantRow[] = [];
  const heroCandidates: Array<{ id: string; sortOrder: number }> = [];

  for (const p of products) {
    const id = uniqueId(p.id);
    const match: PhotoMatch | undefined = photoMap.get(p.barcode);
    if (match) matchedPhotos++;
    const name = match?.name ?? synthesizeName(p);
    const allZero = p.variants.every((v) => v.stockQty === 0);
    const d = derived(p.variants);
    productRows.push({
      id,
      barcode: p.barcode,
      name,
      kind: p.kind as ProductKind,
      priceCents: d.priceCents,
      compareAtPriceCents: match?.compareAtPriceCents ?? null,
      description:
        p.kind === "FRAMES"
          ? FRAME_NOTES[p.sortOrder % FRAME_NOTES.length]
          : (p.firstDescription ?? null),
      material: p.material,
      lensSpec: null,
      lensType: null,
      packSize: null,
      expiresAt: null,
      stockQty: d.stockQty,
      isActive: !allZero,
      isFeatured: false,
      isNew: false,
      sortOrder: p.sortOrder,
      images: match?.images ?? [],
      specs: [],
    });
    if (match && p.kind === "FRAMES" && !allZero) {
      heroCandidates.push({ id, sortOrder: p.sortOrder });
    }
    p.variants.forEach((v, vi) => {
      variantRows.push({
        productId: id,
        csvId: v.csvId,
        supplierRef: v.supplierRef,
        variantKey: v.variantKey,
        description: v.description,
        audience: v.audience,
        colorLabel: v.colorLabel,
        size: v.size,
        colorHex: v.colorHex,
        tintCode: v.tintCode,
        sph: v.sph,
        cyl: v.cyl,
        finalCostCents: v.finalCostCents,
        priceCents: v.priceCents,
        stockQty: v.stockQty,
        trackStock: true,
        isActive: true,
        sortOrder: vi,
      });
    });
  }

  // Curated lens care: one default variant each, trackStock=false so the
  // historically stockQty=0 listings stay purchasable until restocked.
  const lensOffset = products.length + 100;
  for (const [index, p] of LENS_CARE_PRODUCTS.entries()) {
    const packPart = (p.meta ?? "").split("·").map((s) => s.trim())[1];
    const priceCents = Math.round(p.price * 100);
    productRows.push({
      id: p.id,
      barcode: null,
      name: p.name,
      kind: (p.kind === "lenses" ? "LENSES" : "SOLUTIONS") as ProductKind,
      priceCents,
      compareAtPriceCents: p.compareAtPrice ? Math.round(p.compareAtPrice * 100) : null,
      description: p.description ?? null,
      material: null,
      lensSpec: null,
      lensType: parseLensType(p.meta),
      packSize: packPart ?? null,
      expiresAt: p.expiresAt ? new Date(`${p.expiresAt}T00:00:00Z`) : null,
      stockQty: 0,
      isActive: true,
      isFeatured: false,
      isNew: false,
      sortOrder: lensOffset + index,
      images: [],
      specs: p.specs ?? [],
    });
    variantRows.push({
      productId: p.id,
      csvId: null,
      supplierRef: null,
      variantKey: "default",
      description: null,
      audience: null,
      colorLabel: null,
      size: null,
      colorHex: null,
      tintCode: null,
      sph: null,
      cyl: null,
      finalCostCents: 0,
      priceCents,
      stockQty: 0,
      trackStock: false,
      isActive: true,
      sortOrder: 0,
    });
  }

  const heroFeaturedIds = heroCandidates
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, 6)
    .map((h) => h.id);

  await prisma.$transaction(
    async (tx) => {
      await tx.productVariant.deleteMany({});
      await tx.product.deleteMany({});
      const CHUNK = 500;
      for (let i = 0; i < productRows.length; i += CHUNK) {
        await tx.product.createMany({ data: productRows.slice(i, i + CHUNK) });
      }
      for (let i = 0; i < variantRows.length; i += CHUNK) {
        await tx.productVariant.createMany({ data: variantRows.slice(i, i + CHUNK) });
      }
      await tx.storeSettings.upsert({
        where: { id: "singleton" },
        update: { heroFeaturedIds },
        create: {
          id: "singleton",
          announcementText: "Complimentary shipping over $75 · 30-day returns",
          heroFeaturedIds,
        },
      });
    },
    { timeout: 120_000, maxWait: 10_000 },
  );

  const counts = await prisma.product.groupBy({ by: ["kind"], _count: true });
  const variantTotal = await prisma.productVariant.count();
  const purchasable = await prisma.productVariant.count({
    where: { isActive: true, OR: [{ trackStock: false }, { stockQty: { gt: 0 } }] },
  });

  console.log("=== CSV import report ===");
  console.log(`rows in: ${report.rowsIn} skipped: ${report.rowsSkipped} (${JSON.stringify(report.skippedReasons)})`);
  console.log(`distinct barcodes/products: ${report.distinctBarcodes} variants: ${report.variantCount} merged dupes: ${report.mergedDupes}`);
  console.log(`kind variants: ${JSON.stringify(report.kindVariantCounts)} kind products: ${JSON.stringify(report.kindProductCounts)}`);
  console.log(`zero-qty variants: ${report.zeroQtyVariants} zero-qty products: ${report.zeroQtyProducts}`);
  console.log(`invalid hex: ${report.invalidHex} money: ${report.invalidMoney} qty: ${report.invalidQty} sph/cyl: ${report.invalidSphCyl}`);
  console.log(`cross-kind barcodes: ${report.crossKindBarcodes.length} multi-supplier barcodes: ${report.distinctSuppliersByBarcode}`);
  if (report.crossKindBarcodes.length > 0) console.log("cross-kind:", report.crossKindBarcodes.slice(0, 20).join(", "));
  console.log(`photo-matched products: ${matchedPhotos}`);
  console.log(`curated lens-care default variants (trackStock=false): ${LENS_CARE_PRODUCTS.length}`);
  console.log("=== DB counts ===");
  console.log("By kind:", counts.map((c) => `${c.kind}=${c._count}`).join(", "));
  console.log(`variants in DB: ${variantTotal} purchasable variants: ${purchasable}`);
  console.log(`heroFeaturedIds: ${heroFeaturedIds.join(", ")}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
