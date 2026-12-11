"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Destination } from "@prisma/client";
import { createOrder } from "@/lib/admin/actions";
import { FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_FLAT_CENTS } from "@/lib/admin/constants";
import type { ProductDto } from "@/lib/admin/queries";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";
import { formatCents } from "@/lib/format";

type Line = { productId: string; variantId: string; quantity: number };

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface";

export function OrderFormModal({
  open,
  products,
  onClose,
}: {
  open: boolean;
  products: ProductDto[];
  onClose: () => void;
}) {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [destination, setDestination] = useState<Destination>("TRIPOLI");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const close = useCallback(() => onClose(), [onClose]);
  useScrollLock(open);
  useFocusTrap(panelRef, open, close);

  function handleClose() {
    setError(null);
    setDone(null);
    onClose();
  }

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const byId = useMemo(() => new Map(activeProducts.map((p) => [p.id, p])), [activeProducts]);

  function defaultVariantId(productId: string): string {
    const product = byId.get(productId);
    const variants = (product?.variants ?? []).filter((v) => v.isActive);
    const purchasable =
      variants.find((v) => !v.trackStock || v.stockQty > 0) ?? variants[0];
    return purchasable?.id ?? "";
  }

  function variantForLine(line: Line) {
    const product = byId.get(line.productId);
    return (product?.variants ?? []).find((v) => v.id === line.variantId) ?? null;
  }

  const subtotal = lines.reduce(
    (s, l) => s + (variantForLine(l)?.priceCents ?? byId.get(l.productId)?.priceCents ?? 0) * l.quantity,
    0,
  );
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_FLAT_CENTS[destination];

  function addLine() {
    const firstUnused = activeProducts.find((p) => !lines.some((l) => l.productId === p.id));
    if (firstUnused) {
      setLines((prev) => [
        ...prev,
        { productId: firstUnused.id, variantId: defaultVariantId(firstUnused.id), quantity: 1 },
      ]);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await createOrder({
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      destination,
      notes: notes || undefined,
      items: lines.map((l) => ({ variantId: l.variantId, productId: l.productId, quantity: l.quantity })),
    });
    setBusy(false);
    if (result.ok) {
      setDone(`Order ${result.data?.code} created.`);
      setName("");
      setEmail("");
      setPhone("");
      setNotes("");
      setLines([]);
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <>
      <div
        aria-hidden="true"
        onClick={handleClose}
        className={[
          "fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[3px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-form-title"
        aria-hidden={!open}
        inert={!open}
        className={[
          "fixed inset-0 z-[80] overflow-y-auto p-4 transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      >
        <div className="mx-auto my-8 w-full max-w-2xl rounded-card border border-border bg-surface p-6 shadow-2xl sm:p-8" role="document">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">Manual entry</p>
              <h2 id="order-form-title" className="mt-1 font-display text-3xl text-ink">
                New order
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close new order form"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-ink hover:bg-ink hover:text-surface"
            >
              <CloseIcon width={18} height={18} />
            </button>
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ord-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">Customer name</label>
                <input id="ord-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={inputClass} />
              </div>
              <div>
                <label htmlFor="ord-phone" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">Phone</label>
                <input id="ord-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+961 …" className={inputClass} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ord-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">Email</label>
                <input id="ord-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputClass} />
              </div>
              <div>
                <label htmlFor="ord-dest" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">Destination</label>
                <select id="ord-dest" value={destination} onChange={(e) => setDestination(e.target.value as Destination)} className={inputClass}>
                  <option value="TRIPOLI">Tripoli</option>
                  <option value="WORLDWIDE">Worldwide</option>
                </select>
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink">Items</legend>
              <div className="space-y-2">
                {lines.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      aria-label={`Item ${idx + 1} product`}
                      value={line.productId}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) =>
                            i === idx
                              ? { ...l, productId: e.target.value, variantId: defaultVariantId(e.target.value) }
                              : l,
                          ),
                        )
                      }
                      className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-ink outline-none focus:border-ink/40"
                    >
                      {activeProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {formatCents(p.minPriceCents)}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={`Item ${idx + 1} option`}
                      value={line.variantId}
                      onChange={(e) =>
                        setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, variantId: e.target.value } : l)))
                      }
                      className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-ink outline-none focus:border-ink/40"
                    >
                      {(byId.get(line.productId)?.variants ?? [])
                        .filter((v) => v.isActive)
                        .map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label} — {formatCents(v.priceCents)}
                            {v.trackStock ? ` (${v.stockQty} in stock)` : ""}
                          </option>
                        ))}
                    </select>
                    <input
                      aria-label={`Item ${idx + 1} quantity`}
                      type="number"
                      min={1}
                      max={99}
                      value={line.quantity}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, quantity: Math.max(1, Number(e.target.value) || 1) } : l)),
                        )
                      }
                      className="w-16 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-ink outline-none focus:border-ink/40"
                    />
                    <button
                      type="button"
                      aria-label={`Remove item ${idx + 1}`}
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-muted hover:text-ink"
                    >
                      <TrashIcon width={15} height={15} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addLine}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:bg-background-alt"
              >
                <PlusIcon width={13} height={13} /> Add item
              </button>
            </fieldset>

            <div>
              <label htmlFor="ord-notes" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">Notes (optional)</label>
              <textarea id="ord-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputClass} />
            </div>

            <div className="space-y-1 border-t border-border pt-4 text-sm">
              <p className="flex justify-between text-muted"><span>Subtotal</span><span className="text-ink">{formatCents(subtotal)}</span></p>
              <p className="flex justify-between text-muted">
                <span>Shipping</span>
                <span className="text-ink">{shipping === 0 ? "Free" : formatCents(shipping)}</span>
              </p>
              <p className="flex justify-between font-semibold text-ink"><span>Total</span><span>{formatCents(subtotal + shipping)}</span></p>
              <p className="text-[11px] text-muted">Totals are recomputed on the server from product prices.</p>
            </div>

            {error ? (
              <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">{error}</p>
            ) : null}
            {done ? (
              <p role="status" className="rounded-xl bg-background-alt px-4 py-3 text-sm text-ink">{done}</p>
            ) : null}

            <button
              type="submit"
              disabled={busy || lines.length === 0}
              className="inline-flex w-full items-center justify-center rounded-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong disabled:opacity-50"
            >
              {busy ? "Creating…" : "Create order"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
