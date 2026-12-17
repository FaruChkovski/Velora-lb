import { create } from "zustand";

type WishlistState = {
  /**
   * Product id -> wishlisted flag. Keys may be `false` after an optimistic
   * removal so a default `initialIsWishlisted` prop can't re-fill the heart.
   */
  ids: Record<string, boolean>;
  setAll: (ids: string[]) => void;
  setWishlisted: (itemId: string, wishlisted: boolean) => void;
  clear: () => void;
};

export const useWishlistStore = create<WishlistState>((set) => ({
  ids: {},
  setAll: (ids) =>
    set({ ids: Object.fromEntries(ids.map((id) => [id, true])) }),
  setWishlisted: (itemId, wishlisted) =>
    set((state) => ({ ids: { ...state.ids, [itemId]: wishlisted } })),
  clear: () => set({ ids: {} }),
}));

/** Wishlist state for one product, falling back to the server-rendered prop. */
export function useIsWishlisted(itemId: string, fallback = false): boolean {
  return useWishlistStore((state) => state.ids[itemId] ?? fallback);
}

/** Number of saved products, for navbar/menu badges. */
export function useWishlistCount(): number {
  return useWishlistStore(
    (state) => Object.values(state.ids).filter(Boolean).length,
  );
}
