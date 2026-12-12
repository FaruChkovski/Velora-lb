export type ProductKind = "frames" | "lenses" | "solutions";

/** Lens/solution family values (mirrors the Prisma `LensType` enum). */
export type LensTypeValue =
  | "DAILY"
  | "MONTHLY"
  | "TORIC"
  | "MULTIPURPOSE"
  | "SALINE"
  | "DROPS";

/** Single label map shared by DB mapping, the static fallback and facets. */
export const LENS_TYPE_LABELS: Record<LensTypeValue, string> = {
  DAILY: "Daily",
  MONTHLY: "Monthly",
  TORIC: "Toric",
  MULTIPURPOSE: "Multipurpose",
  SALINE: "Saline",
  DROPS: "Drops",
};

export const LENS_TYPE_VALUES: LensTypeValue[] = [
  "DAILY",
  "MONTHLY",
  "TORIC",
  "MULTIPURPOSE",
  "SALINE",
  "DROPS",
];

/**
 * Derive `lensType`/`packSize` from a static meta string such as
 * `"Daily · 30 lenses"` or `"Multipurpose · 360 ml"`.
 */
export function parseLensMeta(
  meta?: string | null,
): { lensType?: LensTypeValue; packSize?: string } {
  if (!meta) return {};
  const parts = meta
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return {};
  const first = parts[0].toLowerCase();
  const lensType = LENS_TYPE_VALUES.find(
    (value) =>
      value.toLowerCase() === first ||
      LENS_TYPE_LABELS[value].toLowerCase() === first,
  );
  if (!lensType) return {};
  return {
    lensType,
    packSize: parts[1] ?? undefined,
  };
}

/** Normalized material for facets/filters: trimmed, or undefined when unset. */
export function normalizeMaterialValue(
  material?: string | null,
): string | undefined {
  const trimmed = material?.trim();
  if (!trimmed || trimmed.toUpperCase() === "UNKNOWN") return undefined;
  return trimmed;
}

/**
 * Storefront-safe variant view. Never carries cost fields — `finalCostCents`
 * exists only on admin DTOs. Sph/Cyl are decimal strings (never Decimal
 * objects) so this survives server→client serialization.
 */
export type ProductVariantView = {
  id: string;
  label: string;
  size?: string;
  colorHex?: string;
  tintCode?: string;
  colorLabel?: string;
  sph?: string;
  cyl?: string;
  description?: string;
  /** Variant price in USD. */
  price: number;
  stockQty: number;
  trackStock: boolean;
  purchasable: boolean;
  isDefault: boolean;
};

export type Product = {
  id: string;
  /** Display name, e.g. "ACETATE G5981/S" */
  name: string;
  /** Price in USD, e.g. 34.99 */
  price: number;
  /**
   * Original price in USD before a discount, e.g. 49.99.
   * When present and greater than `price`, the product is on offer.
   */
  compareAtPrice?: number;
  /** Short marketing copy for cards and the quick-view modal */
  description?: string;
  /** Lens tint used by the placeholder sunglasses artwork */
  tint?: string;
  /** Primary image src (local `public` path or remote URL). Falls back to placeholder art. */
  image?: string;
  /** Full gallery of image srcs for a detail page. */
  images?: string[];
  /** Product family. Defaults to "frames" for the existing sunglasses catalog. */
  kind?: ProductKind;
  /**
   * ISO date (`YYYY-MM-DD`) the stock expires. Items past this date are
   * removed from the shop; omit for products that do not expire.
   */
  expiresAt?: string;
  /** Short card meta line, e.g. "Daily · 30 lenses". */
  meta?: string;
  /** Bullet points shown in the detail page's product details accordion. */
  specs?: string[];
  /**
   * Computed by the catalog (`lib/catalog.ts`) when the product list is built,
   * so render code never has to read the clock. Do not set it by hand.
   */
  expiringSoon?: boolean;
  /** Normalized barcode (CSV products), preserved verbatim as a string. */
  barcode?: string;
  /** Sellable variants, purchasable-first. Absent for legacy static entries. */
  variants?: ProductVariantView[];
  /** Lowest purchasable variant price incl. range when prices differ. */
  minPrice?: number;
  maxPrice?: number;
  /** Denormalized total active variant stock. */
  stockQty?: number;
  /** Frame material (DB column), for the material facet. */
  material?: string;
  /** Frame lens spec line (DB column). */
  lensSpec?: string;
  /** Contact-lens / solution family (DB enum value). */
  lensType?: LensTypeValue;
  /** Pack size line, e.g. "30 lenses" / "360 ml" (DB column). */
  packSize?: string;
  isFeatured?: boolean;
  isNew?: boolean;
};

export function purchasableVariants(product: Product): ProductVariantView[] {
  return (product.variants ?? []).filter((v) => v.purchasable);
}

export function defaultVariant(product: Product): ProductVariantView | undefined {
  return (
    product.variants?.find((v) => v.isDefault) ??
    purchasableVariants(product)[0] ??
    product.variants?.[0]
  );
}

export function hasMultipleVariants(product: Product): boolean {
  return (product.variants?.length ?? 0) > 1;
}

export function productKind(product: Product): ProductKind {
  return product.kind ?? "frames";
}

/** End of the expiry day (UTC), so an item stays on sale through its expiry date. */
function expiryEnd(product: Product): number | null {
  if (!product.expiresAt) return null;
  const end = new Date(`${product.expiresAt}T23:59:59.999Z`);
  return Number.isNaN(end.getTime()) ? null : end.getTime();
}

/**
 * True once the product's expiry date has passed. Products without one never
 * expire. `now` is required so the clock is only ever read inside the cached
 * catalog build, never during a prerender.
 */
export function isExpired(product: Product, now: Date): boolean {
  const end = expiryEnd(product);
  return end !== null && end < now.getTime();
}

/** Whole days until expiry, or null when the product does not expire. */
export function daysUntilExpiry(product: Product, now: Date): number | null {
  const end = expiryEnd(product);
  if (end === null) return null;
  return Math.ceil((end - now.getTime()) / 86_400_000);
}

/** True when the product expires within `days` (and has not expired yet). */
export function isExpiringSoon(
  product: Product,
  now: Date,
  days = 60,
): boolean {
  const remaining = daysUntilExpiry(product, now);
  return remaining !== null && remaining >= 0 && remaining <= days;
}

/** True when the product has a discount (compare-at price above the price). */
export function isOnOffer(product: Product): boolean {
  return (
    typeof product.compareAtPrice === "number" &&
    product.compareAtPrice > product.price
  );
}

/** Whole-dollar saving for an on-offer product, or 0 when not on offer. */
export function offerSaving(product: Product): number {
  return isOnOffer(product)
    ? Math.round((product.compareAtPrice! - product.price) * 100) / 100
    : 0;
}
