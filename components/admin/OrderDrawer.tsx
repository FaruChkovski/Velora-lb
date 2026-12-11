"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { updateOrderStatus } from "@/lib/admin/actions";
import {
  DESTINATION_LABELS,
  KIND_LABELS,
  LENS_TYPE_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
} from "@/lib/admin/labels";
import type { OrderDto } from "@/lib/admin/queries";
import { CloseIcon, MailIcon, WhatsAppIcon } from "@/components/icons";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";
import { formatCents } from "@/lib/format";
import { formatExpiry } from "@/lib/format";

function whatsappLink(order: OrderDto): string {
  const digits = order.customerPhone.replace(/\D/g, "");
  const text = encodeURIComponent(
    `Hello ${order.customerName}, this is Velora about your order ${order.code} (${ORDER_STATUS_LABELS[order.status]}). We'll keep you posted.`,
  );
  return `https://wa.me/${digits}?text=${text}`;
}

function mailLink(order: OrderDto): string {
  const subject = encodeURIComponent(`Velora order ${order.code} — ${ORDER_STATUS_LABELS[order.status]}`);
  const body = encodeURIComponent(
    `Hello ${order.customerName},\n\nYour Velora order ${order.code} is ${ORDER_STATUS_LABELS[order.status].toLowerCase()}.\nTotal: ${formatCents(order.totalCents)}\n\nThank you for shopping with Velora.`,
  );
  return `mailto:${order.customerEmail}?subject=${subject}&body=${body}`;
}

export function OrderDrawer({
  order,
  onClose,
}: {
  order: OrderDto | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const panelRef = useRef<HTMLElement>(null);
  const open = order !== null;
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncedOrderId, setSyncedOrderId] = useState<string | null>(null);

  // Reset local editor state when a different order is opened (render-adjust pattern).
  const orderId = order?.id ?? null;
  if (orderId !== syncedOrderId) {
    setSyncedOrderId(orderId);
    setStatus(order?.status ?? null);
    setError(null);
    setSaving(false);
  }

  const close = useCallback(() => onClose(), [onClose]);
  useScrollLock(open);
  useFocusTrap(panelRef, open, close);

  async function changeStatus(next: OrderStatus) {
    if (!order || next === status) return;
    const prev = status;
    setStatus(next);
    setSaving(true);
    setError(null);
    const result = await updateOrderStatus(order.id, next);
    setSaving(false);
    if (result.ok) {
      router.refresh();
    } else {
      setStatus(prev);
      setError(result.error);
    }
  }

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={[
          "fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[3px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-drawer-title"
        aria-hidden={!open}
        inert={!open}
        className={[
          "fixed inset-y-0 right-0 z-[80] flex w-[min(100vw,30rem)] flex-col border-l border-border bg-surface shadow-2xl",
          "transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 id="order-drawer-title" className="font-display text-2xl text-ink">
              {order ? order.code : "Order"}
            </h2>
            {order ? (
              <p className="text-xs text-muted">
                {formatExpiry(order.createdAt.slice(0, 10))} · {DESTINATION_LABELS[order.destination]}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink transition-colors hover:bg-ink hover:text-surface"
          >
            <CloseIcon width={18} height={18} />
          </button>
        </header>

        {order ? (
          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
            <section aria-label="Customer">
              <h3 className="eyebrow">Customer</h3>
              <p className="mt-2 font-medium text-ink">{order.customerName}</p>
              <p className="text-sm text-muted">{order.customerEmail}</p>
              <p className="text-sm text-muted">{order.customerPhone}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={whatsappLink(order)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-ink hover:text-surface"
                >
                  <WhatsAppIcon width={15} height={15} /> WhatsApp
                </a>
                <a
                  href={mailLink(order)}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-ink hover:text-surface"
                >
                  <MailIcon width={15} height={15} /> Email
                </a>
              </div>
            </section>

            <section aria-label="Items">
              <h3 className="eyebrow">Items</h3>
              <ul className="mt-3 divide-y divide-border">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {item.quantity}× {item.nameSnapshot}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {KIND_LABELS[item.kindSnapshot]}
                        {item.lensType ? ` · ${LENS_TYPE_LABELS[item.lensType]}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-medium text-ink">
                        {formatCents(item.unitPriceCents * item.quantity)}
                      </p>
                      <p className="text-xs text-muted">{formatCents(item.unitPriceCents)} each</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-label="Totals" className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="text-ink">{formatCents(order.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Shipping</span>
                <span className="text-ink">
                  {order.shippingCents === 0 ? "Free" : formatCents(order.shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-semibold text-ink">
                <span>Total</span>
                <span>{formatCents(order.totalCents)}</span>
              </div>
              {order.freeShipping ? (
                <p className="text-xs text-accent">Free shipping unlocked (over $75).</p>
              ) : null}
            </section>

            <section aria-label="Status">
              <label htmlFor="order-status" className="eyebrow">
                Status
              </label>
              <select
                id="order-status"
                value={status ?? order.status}
                disabled={saving}
                onChange={(e) => void changeStatus(e.target.value as OrderStatus)}
                className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none focus:border-ink/40 disabled:opacity-60"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {ORDER_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              {saving ? <p className="mt-2 text-xs text-muted">Saving…</p> : null}
              {error ? (
                <p role="alert" className="mt-2 rounded-xl bg-accent-soft px-3 py-2 text-sm text-accent">
                  {error}
                </p>
              ) : null}
            </section>

            {order.notes ? (
              <section aria-label="Notes">
                <h3 className="eyebrow">Notes</h3>
                <p className="mt-2 rounded-xl bg-background-alt px-4 py-3 text-sm text-ink">{order.notes}</p>
              </section>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-muted">
            No order selected.
          </div>
        )}
      </aside>
    </>
  );
}
