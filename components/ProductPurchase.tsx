"use client";

import { useMemo, useState } from "react";
import { AddToCartButton } from "@/components/AddToCartButton";
import { WishlistButton } from "@/components/WishlistButton";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { formatPrice } from "@/lib/format";
import {
  defaultVariant,
  productKind,
  purchasableVariants,
  type Product,
} from "@/lib/products";

export function ProductPurchase({ product }: { product: Product }) {
  const variants = useMemo(() => product.variants ?? [], [product.variants]);
  const initial = defaultVariant(product);
  const [selectedId, setSelectedId] = useState<string | undefined>(initial?.id);
  const [quantity, setQuantity] = useState(1);

  const selected =
    variants.find((v) => v.id === selectedId) ??
    purchasableVariants(product)[0] ??
    initial;
  const purchasable = variants.filter((v) => v.purchasable);
  const nonePurchasable = variants.length > 0 && purchasable.length === 0;
  const maxQty = selected?.trackStock ? Math.max(1, selected.stockQty) : 99;

  return (
    <div className="mt-7">
      {variants.length > 1 ? (
        <fieldset className="mb-5">
          <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink">
            Choose an option
            {selected ? (
              <span className="ml-2 font-medium normal-case tracking-normal text-muted">
                {selected.label} · {formatPrice(selected.price)}
                {selected.trackStock
                  ? selected.stockQty > 0
                    ? ` · ${selected.stockQty} in stock`
                    : " · Out of stock"
                  : ""}
              </span>
            ) : null}
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const active = selected?.id === variant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  aria-pressed={active}
                  disabled={!variant.purchasable}
                  onClick={() => {
                    setSelectedId(variant.id);
                    setQuantity(1);
                  }}
                  className={[
                    "inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors",
                    active
                      ? "border-ink bg-ink text-surface"
                      : "border-border bg-surface text-ink hover:border-ink/40",
                    variant.purchasable ? "" : "cursor-not-allowed opacity-40 line-through",
                  ].join(" ")}
                >
                  {variant.colorHex ? (
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 rounded-full ring-1 ring-ink/15"
                      style={{ backgroundColor: variant.colorHex }}
                    />
                  ) : null}
                  {variant.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {nonePurchasable ? (
        <p role="status" className="mb-4 rounded-xl bg-background-alt px-4 py-3 text-sm font-medium text-ink">
          Out of stock — no option is currently available.
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="inline-flex h-14 items-center justify-between rounded-full border border-border bg-surface px-2 sm:w-36">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            aria-label="Decrease quantity"
            disabled={quantity <= 1 || nonePurchasable}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-background-alt disabled:opacity-35"
          >
            <MinusIcon width={16} height={16} />
          </button>
          <span className="min-w-6 text-center text-sm font-semibold text-ink" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(maxQty, value + 1))}
            aria-label="Increase quantity"
            disabled={quantity >= maxQty || nonePurchasable}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-background-alt disabled:opacity-35"
          >
            <PlusIcon width={16} height={16} />
          </button>
        </div>

        <AddToCartButton
          product={product}
          variant={selected}
          quantity={quantity}
          disabled={nonePurchasable}
          label={nonePurchasable ? "Out of stock" : "Add to cart"}
          withIcon
          className="h-14 flex-1"
        />
      </div>

      <WishlistButton
        itemId={product.id}
        productName={product.name}
        variant="pill"
        className="mt-3 w-full sm:w-auto"
      />

      <p className="mt-3 text-xs text-muted">
        {nonePurchasable
          ? "This item is out of stock."
          : productKind(product) === "frames"
            ? "In stock · ships within 1–2 business days · complimentary returns"
            : "In stock · ships within 1–2 business days · sealed for hygiene"}
      </p>
    </div>
  );
}
