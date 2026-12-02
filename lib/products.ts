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
};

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
