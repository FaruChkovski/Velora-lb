"use client";

import { useState } from "react";
import { AddToCartButton } from "@/components/AddToCartButton";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { productKind, type Product } from "@/lib/products";

export function ProductPurchase({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="mt-7">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="inline-flex h-14 items-center justify-between rounded-full border border-border bg-surface px-2 sm:w-36">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            aria-label="Decrease quantity"
            disabled={quantity <= 1}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-background-alt disabled:opacity-35"
          >
            <MinusIcon width={16} height={16} />
          </button>
          <span className="min-w-6 text-center text-sm font-semibold text-ink" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(99, value + 1))}
            aria-label="Increase quantity"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-background-alt"
          >
            <PlusIcon width={16} height={16} />
          </button>
        </div>

        <AddToCartButton
          product={product}
          quantity={quantity}
          label="Add to cart"
          withIcon
          className="h-14 flex-1"
        />
      </div>

      <p className="mt-3 text-xs text-muted">
        {productKind(product) === "frames"
          ? "In stock · ships within 1–2 business days · complimentary returns"
          : "In stock · ships within 1–2 business days · sealed for hygiene"}
      </p>
    </div>
  );
}
