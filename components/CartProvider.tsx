"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Product, ProductVariantView } from "@/lib/products";

export type CartItem = {
  /** Line key: variantId when a variant was chosen, else productId. */
  id: string;
  productId: string;
  variantId?: string;
  variantLabel?: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
};

type CartContextValue = {
  items: CartItem[];
  /** Total number of units across all line items. */
  count: number;
  /** Subtotal in USD. */
  total: number;
  /** True once the persisted cart has been read from localStorage. */
  hydrated: boolean;
  isOpen: boolean;
  addToCart: (
    product: Product,
    quantity?: number,
    variant?: ProductVariantView,
  ) => void;
  removeFromCart: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

// v2 keys lines by variant; v1 carts (product-keyed) are discarded on hydrate.
const STORAGE_KEY = "velora.cart.v2";
const MAX_QUANTITY = 99;

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.price === "number" &&
    typeof item.quantity === "number" &&
    item.quantity > 0
  );
}

function clampQuantity(quantity: number): number {
  return Math.min(MAX_QUANTITY, Math.max(1, Math.round(quantity)));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Restore the cart after mount so server and client markup match.
  useEffect(() => {
    try {
      window.localStorage.removeItem("velora.cart.v1");
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // Client-only persisted state must be applied after mount so the
          // server-rendered markup stays deterministic.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setItems(parsed.filter(isCartItem).map((item) => ({
            ...item,
            productId: item.productId ?? item.id,
            quantity: clampQuantity(item.quantity),
          })));
        }
      }
    } catch {
      // Corrupt or unavailable storage: start with an empty cart.
    }
    setHydrated(true);
  }, []);

  // Persist only after the initial read, so an empty first render never
  // overwrites a cart that is still being restored.
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage can be full or blocked; the in-memory cart still works.
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addToCart = useCallback(
    (product: Product, quantity = 1, variant?: ProductVariantView) => {
      const amount = clampQuantity(quantity);
      const lineId = variant?.id ?? product.id;
      setItems((current) => {
        const existing = current.find((item) => item.id === lineId);
        if (existing) {
          return current.map((item) =>
            item.id === lineId
              ? { ...item, quantity: clampQuantity(item.quantity + amount) }
              : item,
          );
        }
        return [
          ...current,
          {
            id: lineId,
            productId: product.id,
            variantId: variant?.id,
            variantLabel: variant?.label,
            name: product.name,
            price: variant?.price ?? product.price,
            quantity: amount,
            image: product.image,
          },
        ];
      });
      setIsOpen(true);
    },
    [],
  );

  const removeFromCart = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setItems((current) => {
      if (quantity <= 0) return current.filter((item) => item.id !== id);
      return current.map((item) =>
        item.id === id ? { ...item, quantity: clampQuantity(quantity) } : item,
      );
    });
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const total = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    return {
      items,
      count,
      total,
      hydrated,
      isOpen,
      addToCart,
      removeFromCart,
      setQuantity,
      clearCart,
      openCart,
      closeCart,
    };
  }, [
    items,
    hydrated,
    isOpen,
    addToCart,
    removeFromCart,
    setQuantity,
    clearCart,
    openCart,
    closeCart,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a <CartProvider>.");
  }
  return context;
}
