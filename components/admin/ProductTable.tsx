"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toggleProductActive } from "@/lib/admin/actions";
import { LOW_STOCK_THRESHOLD } from "@/lib/admin/constants";
import type { ProductDto } from "@/lib/admin/queries";
import { formatCents, formatExpiry } from "@/lib/format";
import { ProductPlaceholderArt } from "@/components/ProductPlaceholderArt";
import { ExpiryBadge } from "@/components/admin/StatusBadge";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { EmptyState } from "@/components/admin/EmptyState";
import { PlusIcon } from "@/components/icons";

function badgesFor(p: ProductDto): string[] {
  const badges: string[] = [];
  if (p.isNew) badges.push("New");
  if (p.isFeatured) badges.push("Featured");
  if (p.compareAtPriceCents && p.compareAtPriceCents > p.priceCents) badges.push("Sale");
  return badges;
}

function stockClass(qty: number): string {
  if (qty === 0) return "font-semibold text-accent";
  if (qty <= LOW_STOCK_THRESHOLD) return "font-semibold text-ink";
  return "text-ink";
}

export function ProductTable({
  products,
  group,
  initialNew = false,
  emptyTitle,
  view = "table",
}: {
  products: ProductDto[];
  group: "frames" | "lensCare";
  initialNew?: boolean;
  emptyTitle?: string;
  view?: "table" | "grid";
}) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(initialNew);
  const [editing, setEditing] = useState<ProductDto | null>(null);
  const [activeMap, setActiveMap] = useState<Record<string, boolean>>({});
  const [toggleBusy, setToggleBusy] = useState<string | null>(null);

  const closeForm = useCallback(() => {
    setFormOpen(false);
    setEditing(null);
  }, []);

  async function onToggle(p: ProductDto) {
    const next = !(activeMap[p.id] ?? p.isActive);
    setActiveMap((prev) => ({ ...prev, [p.id]: next }));
    setToggleBusy(p.id);
    const result = await toggleProductActive(p.id, next);
    setToggleBusy(null);
    if (result.ok) {
      router.refresh();
    } else {
      setActiveMap((prev) => ({ ...prev, [p.id]: !next }));
    }
  }

  function renderThumb(p: ProductDto, imgClassName: string) {
    const img = p.images[0];
    return img ? (
      <Image src={img} alt="" fill sizes="96px" className="object-contain p-1.5" />
    ) : (
      <span className="flex h-full items-center justify-center p-2">
        <ProductPlaceholderArt
          product={{
            id: p.id,
            name: p.name,
            price: p.priceCents / 100,
            kind: p.kind === "FRAMES" ? "frames" : p.kind === "LENSES" ? "lenses" : "solutions",
          }}
          className={imgClassName}
        />
      </span>
    );
  }

  function renderBadges(p: ProductDto) {
    return (
      <>
        {badgesFor(p).map((b) => (
          <span
            key={b}
            className={
              b === "Sale"
                ? "rounded-full bg-accent px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-surface"
                : "rounded-full bg-background-alt px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted ring-1 ring-border"
            }
          >
            {b}
          </span>
        ))}
        {p.expiry ? <ExpiryBadge state={p.expiry} /> : null}
      </>
    );
  }

  function renderActiveSwitch(p: ProductDto) {
    const active = activeMap[p.id] ?? p.isActive;
    return (
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={`${active ? "Deactivate" : "Activate"} ${p.name}`}
        disabled={toggleBusy === p.id}
        onClick={() => void onToggle(p)}
        className={[
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
          active ? "bg-ink" : "bg-border-strong",
        ].join(" ")}
      >
        <span
          aria-hidden="true"
          className={[
            "inline-block transform rounded-full bg-surface shadow transition-transform",
            active ? "translate-x-6" : "translate-x-1",
          ].join(" ")}
          style={{ height: 18, width: 18 }}
        />
      </button>
    );
  }

  function renderEditButton(p: ProductDto) {
    return (
      <button
        type="button"
        onClick={() => {
          setEditing(p);
          setFormOpen(true);
        }}
        className="rounded-full border border-border bg-background px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-ink hover:text-surface"
      >
        Edit
      </button>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-surface transition-colors hover:bg-ink-strong"
        >
          <PlusIcon width={14} height={14} /> Add product
        </button>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title={emptyTitle ?? "No products found"}
          copy="Try a different search, or add a new product."
        />
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <article
              key={p.id}
              className="flex flex-col rounded-card bg-surface p-4 ring-1 ring-ink/5"
            >
              <div className="flex items-start gap-3">
                <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-background ring-1 ring-ink/5">
                  {renderThumb(p, "h-full w-full")}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-medium text-ink">{p.name}</h3>
                  <p className="mt-0.5 text-[11px] text-muted">{p.id}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {renderBadges(p)}
                  </p>
                  {p.expiresAt ? (
                    <p className="mt-1 text-[11px] text-muted">
                      Expires {formatExpiry(p.expiresAt)}
                    </p>
                  ) : null}
                </div>
              </div>

              <dl className="mt-4 space-y-1.5 text-sm text-muted">
                <div className="flex items-center justify-between gap-3">
                  <dt>{group === "frames" ? "Material / Spec" : "Pack / Type"}</dt>
                  <dd className="text-right text-ink">
                    {group === "frames" ? (
                      <>
                        <span className="block">{p.material ?? "—"}</span>
                        <span className="block text-xs text-muted">{p.lensSpec ?? "—"}</span>
                      </>
                    ) : (
                      <>
                        <span className="block">{p.packSize ?? "—"}</span>
                        <span className="block text-xs text-muted">{p.lensType ?? "—"}</span>
                      </>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>Barcode</dt>
                  <dd className="text-ink">{p.barcode ?? "—"}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>Variants</dt>
                  <dd className="text-ink">{p.variantCount}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>Price</dt>
                  <dd className="text-right">
                    <span className="font-medium text-ink">
                      {formatCents(p.minPriceCents)}
                    </span>
                    {p.compareAtPriceCents && p.compareAtPriceCents > p.priceCents ? (
                      <span className="block text-xs text-muted line-through">
                        {formatCents(p.compareAtPriceCents)}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt>Total stock</dt>
                  <dd className={stockClass(p.totalStock)}>
                    {p.totalStock}
                    {p.totalStock <= LOW_STOCK_THRESHOLD && p.totalStock > 0 ? (
                      <span className="ml-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                        Low
                      </span>
                    ) : null}
                  </dd>
                </div>
              </dl>

              <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                <span className="inline-flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                    Active
                  </span>
                  {renderActiveSwitch(p)}
                </span>
                {renderEditButton(p)}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card bg-surface ring-1 ring-ink/5">
          <table className="w-full min-w-[820px] text-left text-sm">
            <caption className="sr-only">{group === "frames" ? "Frames catalog" : "Lens care catalog"}</caption>
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted">
                <th scope="col" className="sticky left-0 bg-surface px-5 py-3.5 font-semibold">Product</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Material / Spec</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Barcode</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Variants</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Price</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Total stock</th>
                <th scope="col" className="px-4 py-3.5 font-semibold">Active</th>
                <th scope="col" className="px-5 py-3.5 text-right font-semibold">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map((p) => {
                return (
                  <tr key={p.id} className="transition-colors hover:bg-background-alt/60">
                    <th scope="row" className="sticky left-0 bg-surface px-5 py-3.5">
                      <span className="flex items-center gap-3">
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-background ring-1 ring-ink/5">
                          {renderThumb(p, "h-full w-full")}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-ink">{p.name}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-muted">{p.id}</span>
                            {renderBadges(p)}
                          </span>
                          {p.expiresAt ? (
                            <span className="mt-0.5 block text-[11px] text-muted">
                              Expires {formatExpiry(p.expiresAt)}
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </th>
                    <td className="px-4 py-3.5 text-muted">
                      {group === "frames" ? (
                        <>
                          <span className="block">{p.material ?? "—"}</span>
                          <span className="block text-xs">{p.lensSpec ?? "—"}</span>
                        </>
                      ) : (
                        <>
                          <span className="block">{p.packSize ?? "—"}</span>
                          <span className="block text-xs">{p.lensType ?? "—"}</span>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-muted">{p.barcode ?? "—"}</td>
                    <td className="px-4 py-3.5 text-muted">{p.variantCount}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-ink">{formatCents(p.minPriceCents)}</span>
                      {p.compareAtPriceCents && p.compareAtPriceCents > p.priceCents ? (
                        <span className="block text-xs text-muted line-through">
                          {formatCents(p.compareAtPriceCents)}
                        </span>
                      ) : null}
                    </td>
                    <td className={`px-4 py-3.5 ${stockClass(p.totalStock)}`}>
                      {p.totalStock}
                      {p.totalStock <= LOW_STOCK_THRESHOLD && p.totalStock > 0 ? (
                        <span className="block text-[10px] font-medium uppercase tracking-[0.12em] text-muted">Low</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5">{renderActiveSwitch(p)}</td>
                    <td className="px-5 py-3.5 text-right">{renderEditButton(p)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {formOpen ? (
        <ProductFormModal
          key={editing ? `edit-${editing.id}` : "create"}
          product={editing}
          group={group}
          open={formOpen}
          onClose={closeForm}
        />
      ) : null}
    </div>
  );
}
