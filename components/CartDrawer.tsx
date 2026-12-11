"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import {
  ArrowRightIcon,
  CartIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
  TruckIcon,
} from "@/components/icons";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";
import { formatPrice } from "@/lib/format";

const FREE_SHIPPING_THRESHOLD = 75;

export function CartDrawer() {
  const {
    items,
    count,
    total,
    isOpen,
    closeCart,
    setQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const panelRef = useRef<HTMLElement>(null);
  const [checkoutNote, setCheckoutNote] = useState(false);

  const close = useCallback(() => {
    setCheckoutNote(false);
    closeCart();
  }, [closeCart]);

  useScrollLock(isOpen);
  useFocusTrap(panelRef, isOpen, close);

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - total);
  const progress = Math.min(100, (total / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={close}
        className={[
          "fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[3px] transition-opacity duration-300",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      />

      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={[
          "fixed inset-y-0 right-0 z-[80] flex w-[min(100vw,28rem)] flex-col border-l border-border bg-surface shadow-2xl",
          "transition-transform duration-300 ease-out",
          isOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-baseline gap-2">
            <h2 id="cart-drawer-title" className="font-display text-2xl text-ink">
              Your cart
            </h2>
            <span className="text-xs font-medium text-muted">
              {count} {count === 1 ? "item" : "items"}
            </span>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close cart"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink transition-colors hover:bg-ink hover:text-surface"
          >
            <CloseIcon width={18} height={18} />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-background-alt text-ink">
              <CartIcon width={26} height={26} />
            </span>
            <div>
              <p className="font-display text-2xl text-ink">Your cart is empty</p>
              <p className="mt-1 text-sm text-muted">
                Find a frame that suits the light.
              </p>
            </div>
            <Link
              href="/products"
              onClick={close}
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-surface transition-colors hover:bg-ink-strong"
            >
              Browse the collection
              <ArrowRightIcon width={15} height={15} />
            </Link>
          </div>
        ) : (
          <>
            <div className="border-b border-border bg-background-alt px-5 py-3">
              <p className="flex items-center gap-2 text-xs text-ink">
                <TruckIcon width={16} height={16} className="shrink-0" />
                {remaining > 0 ? (
                  <span>
                    You&apos;re <strong>{formatPrice(remaining)}</strong> away from
                    complimentary shipping.
                  </span>
                ) : (
                  <span>Complimentary shipping unlocked.</span>
                )}
              </p>
              <div
                className="mt-2 h-1 overflow-hidden rounded-full bg-ink/10"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={FREE_SHIPPING_THRESHOLD}
                aria-valuenow={Math.min(total, FREE_SHIPPING_THRESHOLD)}
                aria-label="Progress toward free shipping"
              >
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4">
                  <Link
                    href={`/products/${item.productId}`}
                    onClick={close}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface ring-1 ring-ink/5"
                  >
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-contain p-2"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center">
                        <CartIcon width={22} height={22} className="text-muted" />
                      </span>
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.productId}`}
                        onClick={close}
                        className="truncate text-sm font-semibold text-ink hover:text-accent"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="shrink-0 rounded-full p-1 text-muted transition-colors hover:bg-background-alt hover:text-ink"
                      >
                        <TrashIcon width={16} height={16} />
                      </button>
                    </div>
                    {item.variantLabel ? (
                      <p className="mt-0.5 text-xs text-muted">{item.variantLabel}</p>
                    ) : null}
                    <p className="mt-0.5 text-xs text-muted">
                      {formatPrice(item.price)}
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="inline-flex items-center rounded-full border border-border">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink transition-colors hover:bg-background-alt disabled:opacity-40"
                          disabled={item.quantity <= 1}
                        >
                          <MinusIcon width={13} height={13} />
                        </button>
                        <span
                          className="min-w-7 text-center text-xs font-semibold text-ink"
                          aria-live="polite"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink transition-colors hover:bg-background-alt"
                        >
                          <PlusIcon width={13} height={13} />
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-ink">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="border-t border-border px-5 py-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="text-lg font-semibold text-ink">
                  {formatPrice(total)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-muted">
                Shipping and taxes calculated at checkout.
              </p>

              <button
                type="button"
                onClick={() => setCheckoutNote(true)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
              >
                Continue to checkout
                <ArrowRightIcon width={15} height={15} />
              </button>

              {checkoutNote ? (
                <p role="status" className="mt-3 rounded-xl bg-background-alt p-3 text-xs leading-relaxed text-ink">
                  Online checkout is not available in this preview. Email{" "}
                  <a
                    href="mailto:hello@velora-lb.com?subject=Velora%20order"
                    className="font-semibold underline underline-offset-2"
                  >
                    hello@velora-lb.com
                  </a>{" "}
                  and we&apos;ll help you place the order.
                </p>
              ) : null}

              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-[11px] uppercase tracking-[0.14em] text-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  Clear cart
                </button>
                <button
                  type="button"
                  onClick={close}
                  className="text-[11px] uppercase tracking-[0.14em] text-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  Continue shopping
                </button>
              </div>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
