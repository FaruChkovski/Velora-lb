"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { CheckIcon, PlusIcon } from "@/components/icons";
import { SantaHat } from "@/components/SantaHat";
import type { Product, ProductVariantView } from "@/lib/products";

type AddToCartButtonProps = {
  product: Product;
  /** Selected variant; defaults to the product's default variant. */
  variant?: ProductVariantView;
  /** Number of units to add per click. */
  quantity?: number;
  disabled?: boolean;
  /** Optional callback hook fired after the item is added to cart. */
  onAddToCart?: (product: Product) => void;
  label?: string;
  className?: string;
  /** Tight padding and smaller type, for product cards. */
  compact?: boolean;
  /** Show a plus icon instead of a check while idle. */
  withIcon?: boolean;
};

export function AddToCartButton({
  product,
  variant,
  quantity = 1,
  disabled = false,
  onAddToCart,
  label = "Add to cart",
  className = "",
  compact = false,
  withIcon = false,
}: AddToCartButtonProps) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  function handleClick() {
    if (disabled) return;
    addToCart(product, quantity, variant);
    onAddToCart?.(product);
    setAdded(true);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setAdded(false), 1800);
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      className={[
        "group/button relative inline-flex w-full items-center justify-center gap-2 rounded-full",
        "bg-ink font-semibold text-surface",
        "transition-all duration-200 hover:bg-ink-strong hover:shadow-lg hover:shadow-ink/10 active:scale-[0.98]",
        "christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e] christmas:hover:shadow-[0_12px_26px_rgba(179,18,42,0.26)]",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
        compact ? "px-3 py-2.5 text-[11px] uppercase tracking-[0.14em]" : "px-6 py-4 text-sm",
        className,
      ].join(" ")}
    >
      {!compact ? (
        <SantaHat className="-right-1 -top-3.5 h-7 w-7 rotate-12" />
      ) : null}
      {added ? (
        <CheckIcon width={compact ? 14 : 18} height={compact ? 14 : 18} />
      ) : withIcon ? (
        <PlusIcon width={compact ? 14 : 18} height={compact ? 14 : 18} />
      ) : null}
      <span>{added ? "Added" : label}</span>
      <span className="sr-only" aria-live="polite">
        {added ? `${product.name} added to cart` : ""}
      </span>
    </button>
  );
}
