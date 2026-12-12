import { cacheLife, cacheTag } from "next/cache";
import { isDbConfigured, prisma } from "@/lib/db";
import {
  LENS_TYPE_LABELS,
  isExpired,
  isExpiringSoon,
  normalizeMaterialValue,
  parseLensMeta,
  productKind,
  type LensTypeValue,
  type Product,
  type ProductVariantView,
} from "@/lib/products";
import { variantLabel } from "@/lib/import/stockCsv";
import { LENS_CARE_PRODUCTS } from "@/lib/lensCare";

export type Catalog = {
  /** Everything on sale right now: frames, contact lenses and solutions. */
  all: Product[];
  /** In-date contact lenses and solutions. */
  lensCare: Product[];
};

export type StoreSettingsData = {
  announcementText: string;
  offerTitle: string | null;
  offerText: string | null;
  heroFeaturedIds: string[];
};

export const DEFAULT_SETTINGS: StoreSettingsData = {
  announcementText: "Complimentary shipping over $75 · 30-day returns",
  offerTitle: null,
  offerText: null,
  heroFeaturedIds: [],
};

const LENS_TYPE_META = LENS_TYPE_LABELS;

/** Primary image rule: prefer the `.5.` gallery shot when present. */
function primaryImage(images: string[]): string | undefined {
  return images.find((src) => /\.5\.jpg$/i.test(src)) ?? images[0];
}

type DbVariant = {
  id: string;
  description: string | null;
  colorLabel: string | null;
  size: string | null;
  colorHex: string | null;
  tintCode: string | null;
  sph: { toString(): string } | null;
  cyl: { toString(): string } | null;
  priceCents: number;
  stockQty: number;
  trackStock: boolean;
  isActive: boolean;
  sortOrder: number;
};

export type DbProduct = {
  id: string;
  barcode: string | null;
  name: string;
  kind: "FRAMES" | "LENSES" | "SOLUTIONS";
  priceCents: number;
  stockQty: number;
  compareAtPriceCents: number | null;
  description: string | null;
  material: string | null;
  lensSpec: string | null;
  lensType: LensTypeValue | null;
  packSize: string | null;
  expiresAt: Date | null;
  isFeatured?: boolean;
  isNew?: boolean;
  images: string[];
  specs: string[];
  variants: DbVariant[];
};

function isPurchasable(v: DbVariant): boolean {
  return v.isActive && (!v.trackStock || v.stockQty > 0);
}

function variantViews(variants: DbVariant[]): ProductVariantView[] {
  const views = variants.map((v) => {
    const sph = v.sph ? v.sph.toString() : null;
    const cyl = v.cyl ? v.cyl.toString() : null;
    return {
      id: v.id,
      label: variantLabel({
        size: v.size,
        colorHex: v.colorHex,
        tintCode: v.tintCode,
        colorLabel: v.colorLabel,
        sph,
        cyl,
        description: v.description,
      }),
      size: v.size ?? undefined,
      colorHex: v.colorHex ?? undefined,
      tintCode: v.tintCode ?? undefined,
      colorLabel: v.colorLabel ?? undefined,
      sph: sph ?? undefined,
      cyl: cyl ?? undefined,
      description: v.description ?? undefined,
      price: v.priceCents / 100,
      stockQty: v.stockQty,
      trackStock: v.trackStock,
      purchasable: isPurchasable(v),
      isDefault: false,
      sortOrder: v.sortOrder,
    };
  });
  // Active first, purchasable first, then stable sort order.
  views.sort((a, b) => {
    const pa = a.purchasable ? 0 : 1;
    const pb = b.purchasable ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return a.sortOrder - b.sortOrder;
  });
  const firstPurchasable = views.findIndex((v) => v.purchasable);
  if (firstPurchasable >= 0) views[firstPurchasable].isDefault = true;
  else if (views.length > 0) views[0].isDefault = true;
  return views.map((view) => {
    const { sortOrder, ...rest } = view;
    void sortOrder;
    return rest;
  });
}

export function mapDbProduct(p: DbProduct): Product {
  const kind =
    p.kind === "FRAMES" ? "frames" : p.kind === "LENSES" ? "lenses" : "solutions";
  const variants = variantViews(p.variants ?? []);
  const lead = variants.find((v) => v.isDefault) ?? variants[0];
  const curatedMeta = [
    p.lensType ? LENS_TYPE_META[p.lensType] : undefined,
    p.packSize ?? undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  let meta: string | undefined;
  if (kind === "frames") {
    meta =
      [
        p.material ?? undefined,
        lead?.size,
        lead?.colorLabel,
        p.lensSpec ?? undefined,
      ]
        .filter(Boolean)
        .join(" · ") || undefined;
  } else if (p.lensType || p.packSize) {
    meta = curatedMeta || undefined;
  } else if (kind === "lenses") {
    meta =
      [
        lead?.sph ? `Sph ${lead.sph}` : undefined,
        lead?.cyl ? `Cyl ${lead.cyl}` : undefined,
        lead?.description,
      ]
        .filter(Boolean)
        .join(" · ") || undefined;
  } else {
    meta = lead?.description ?? undefined;
  }
  // Cost is admin-only: deliberately never mapped onto the storefront DTO.
  const purchasable = variants.filter((v) => v.purchasable);
  const prices = purchasable.map((v) => v.price);

  return {
    id: p.id,
    barcode: p.barcode ?? undefined,
    name: p.name,
    price: p.priceCents / 100,
    minPrice: prices.length > 0 ? Math.min(...prices) : p.priceCents / 100,
    maxPrice: prices.length > 0 ? Math.max(...prices) : p.priceCents / 100,
    stockQty: p.stockQty,
    compareAtPrice: p.compareAtPriceCents ? p.compareAtPriceCents / 100 : undefined,
    description: p.description ?? undefined,
    kind,
    images: p.images,
    image: primaryImage(p.images),
    expiresAt: p.expiresAt ? p.expiresAt.toISOString().slice(0, 10) : undefined,
    meta,
    specs: p.specs,
    variants,
    material: normalizeMaterialValue(p.material),
    lensSpec: p.lensSpec ?? undefined,
    lensType: p.lensType ?? undefined,
    packSize: p.packSize ?? undefined,
    isFeatured: p.isFeatured ?? false,
    isNew: p.isNew ?? false,
  };
}

function staticCatalog(now: Date): Catalog {
  // Decision 7 consequence: the CSV is never read at runtime and is absent on
  // Vercel/CI, so an unseeded DB shows lens care only (until `pnpm db:seed`
  // runs per environment). REAL_PRODUCTS is no longer part of the fallback.
  const lensCare = LENS_CARE_PRODUCTS.filter(
    (product) => !isExpired(product, now),
  ).map((product) => ({
    ...product,
    ...parseLensMeta(product.meta),
    isFeatured: false,
    isNew: false,
    variants: [
      {
        id: `${product.id}#default`,
        label: product.meta ?? "Standard",
        description: product.meta,
        price: product.price,
        stockQty: 0,
        trackStock: false,
        purchasable: true,
        isDefault: true,
      },
    ],
    expiringSoon: isExpiringSoon(product, now),
  }));
  return { all: lensCare, lensCare };
}

/**
 * The live catalog. DB-primary (Prisma) once seeded; falls back to the static
 * seed source when no DATABASE_URL is configured or the DB is unreachable, so
 * storefront builds never break. The clock is read inside this cached
 * function, so `new Date()` never runs during a prerender; the entry is
 * refreshed hourly and revalidated on admin mutations via the "catalog" tag.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const now = new Date();

  if (isDbConfigured()) {
    try {
      const rows = await prisma.product.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        include: {
          variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
        },
      });
      if (rows.length > 0) {
        const lensCare = rows
          .filter((p) => p.kind !== "FRAMES")
          .map(mapDbProduct)
          .filter((product) => !isExpired(product, now))
          .map((product) => ({
            ...product,
            expiringSoon: isExpiringSoon(product, now),
          }));
        const all = [
          ...rows.filter((p) => p.kind === "FRAMES").map(mapDbProduct),
          ...lensCare,
        ];
        return { all, lensCare };
      }
    } catch (error) {
      console.warn("[catalog] DB read failed, using static fallback:", error);
    }
  }

  return staticCatalog(now);
}

/** Storefront settings singleton, with hardcoded fallbacks when unseeded. */
export async function getStoreSettings(): Promise<StoreSettingsData> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  if (isDbConfigured()) {
    try {
      const row = await prisma.storeSettings.findUnique({
        where: { id: "singleton" },
      });
      if (row) {
        return {
          announcementText: row.announcementText,
          offerTitle: row.offerTitle,
          offerText: row.offerText,
          heroFeaturedIds: row.heroFeaturedIds,
        };
      }
    } catch (error) {
      console.warn("[catalog] settings read failed, using defaults:", error);
    }
  }
  return DEFAULT_SETTINGS;
}

export async function getProduct(id: string): Promise<Product | undefined> {
  const { all } = await getCatalog();
  return all.find((product) => product.id === id);
}

/**
 * Related products, preferring the same family (frames, lenses, solutions) and
 * starting just after the current item so the set rotates.
 */
export async function getRelatedProducts(
  id: string,
  count = 4,
): Promise<Product[]> {
  const { all } = await getCatalog();
  const index = all.findIndex((product) => product.id === id);
  if (index === -1) return all.slice(0, count);

  const current = all[index];
  const kind = productKind(current);
  const rotated = [...all.slice(index + 1), ...all.slice(0, index)];

  return [
    ...rotated.filter((product) => productKind(product) === kind),
    ...rotated.filter((product) => productKind(product) !== kind),
  ].slice(0, count);
}
