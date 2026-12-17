import type { Product } from "@/lib/products";

export type WishlistErrorCode =
  | "UNAUTHENTICATED"
  | "NOT_FOUND"
  | "VALIDATION"
  | "ERROR";

export type WishlistToggleResult =
  | { ok: true; wishlisted: boolean }
  | { ok: false; code: WishlistErrorCode; error: string };

export type WishlistIdsResult =
  | { ok: true; ids: string[] }
  | { ok: false; code: WishlistErrorCode; error: string };

export type WishlistItem = {
  /** Wishlist row id. */
  id: string;
  productId: string;
  /** ISO timestamp of when the item was saved. */
  createdAt: string;
  product: Product;
};

export type WishlistResult =
  | { ok: true; items: WishlistItem[] }
  | { ok: false; code: WishlistErrorCode; error: string };
