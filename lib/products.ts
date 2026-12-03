export type ProductKind = "frames" | "lenses" | "solutions";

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
};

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
