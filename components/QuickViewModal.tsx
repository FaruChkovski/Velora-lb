"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductPlaceholderArt } from "@/components/ProductPlaceholderArt";
import { ArrowRightIcon, CloseIcon } from "@/components/icons";
import { useScrollLock } from "@/components/useOverlay";
import { formatExpiry, formatPrice } from "@/lib/format";
import {
  defaultVariant,
  productKind,
  type Product,
} from "@/lib/products";

export function QuickViewModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  const kind = productKind(product);
  const variants = product.variants ?? [];
  const [selectedId, setSelectedId] = useState<string | undefined>(
    defaultVariant(product)?.id,
  );
  const selectedVariant =
    variants.find((v) => v.id === selectedId) ?? defaultVariant(product);
  const nonePurchasable =
    variants.length > 0 && !variants.some((v) => v.purchasable);

  useScrollLock(true);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();

    // Close on Escape. The native `close` event is intentionally not used to
    // signal React: `dialog.close()` (called during StrictMode's synthetic
    // cleanup) queues that event asynchronously, so a re-mounted listener would
    // catch it and immediately dismiss the modal. Every dismissal path here
    // already calls `onClose` directly.
    const handleCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };

    dialog.addEventListener("cancel", handleCancel);

    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        dialogRef.current?.close();
        onClose();
      }}
      className="m-auto w-[min(94vw,62rem)] max-h-[92vh] overflow-y-auto rounded-[1.75rem] border border-border bg-surface p-0 text-ink shadow-2xl outline-none open:animate-fade-in"
    >
      <div className="relative grid gap-0 sm:grid-cols-[1.05fr_1fr]">
        <button
          type="button"
          onClick={() => {
            dialogRef.current?.close();
            onClose();
          }}
          aria-label="Close quick view"
          className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface/90 text-ink backdrop-blur transition-colors hover:bg-ink hover:text-surface"
        >
          <CloseIcon width={18} height={18} />
        </button>

        <div className="relative flex min-h-[18rem] items-center justify-center overflow-hidden rounded-t-[1.75rem] bg-surface p-8 sm:min-h-[30rem] sm:rounded-l-[1.75rem] sm:rounded-tr-none">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-12 -top-12 h-48 w-48 rounded-full bg-white/50 blur-2xl"
          />
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 94vw, 32rem"
              className="object-contain p-6 drop-shadow-[0_24px_30px_rgba(27,25,23,0.12)]"
            />
          ) : (
            <ProductPlaceholderArt product={product} className="h-full w-full" />
          )}
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-10">
          <p className="eyebrow">Quick view</p>
          <h3 id={titleId} className="mt-3 font-display text-3xl leading-tight sm:text-4xl">
            {product.name}
          </h3>
          <p className="mt-2 text-lg font-semibold text-ink">
            {formatPrice(selectedVariant?.price ?? product.price)}
          </p>
          {variants.length > 1 ? (
            <div className="mt-3">
              <label htmlFor="quick-variant" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                Option
              </label>
              <select
                id="quick-variant"
                value={selectedVariant?.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-ink outline-none focus:border-ink/40"
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id} disabled={!v.purchasable}>
                    {v.label} — {formatPrice(v.price)}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <p className="mt-4 text-sm leading-relaxed text-muted">
            {product.description ?? "Quality eyewear and lens care from Velora."}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-5 text-xs">
            {kind === "frames" ? (
              <>
                <div>
                  <dt className="text-muted">Frame</dt>
                  <dd className="mt-1 font-medium text-ink">Hand-polished acetate</dd>
                </div>
                <div>
                  <dt className="text-muted">Lenses</dt>
                  <dd className="mt-1 font-medium text-ink">UV400 protection</dd>
                </div>
              </>
            ) : (
              <>
                <div>
                  <dt className="text-muted">Type</dt>
                  <dd className="mt-1 font-medium text-ink">
                    {kind === "lenses" ? "Contact lenses" : "Lens solution"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Expires</dt>
                  <dd
                    className={[
                      "mt-1 font-medium",
                      product.expiringSoon ? "text-accent" : "text-ink",
                    ].join(" ")}
                  >
                    {product.expiresAt ? formatExpiry(product.expiresAt) : "—"}
                  </dd>
                </div>
              </>
            )}
          </dl>

          <div className="mt-7 flex flex-col gap-3">
            <AddToCartButton
              product={product}
              variant={selectedVariant}
              disabled={nonePurchasable}
              label={nonePurchasable ? "Out of stock" : undefined}
              onAddToCart={onClose}
              withIcon
            />
            <Link
              href={`/products/${product.id}`}
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/15 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-surface"
            >
              View full details
              <ArrowRightIcon width={15} height={15} />
            </Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}
