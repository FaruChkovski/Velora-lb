"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { ORDER_STATUSES, ORDER_TAB_LABELS } from "@/lib/admin/labels";
import { PlusIcon, SearchIcon } from "@/components/icons";
import { OrderFormModal } from "@/components/admin/OrderFormModal";
import type { ProductDto } from "@/lib/admin/queries";

export function OrdersToolbar({
  status,
  q,
  products,
}: {
  status: OrderStatus | null;
  q: string;
  products: ProductDto[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState(q);
  const [formOpen, setFormOpen] = useState(false);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (search.trim()) params.set("q", search.trim());
      const qs = params.toString();
      router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
    }, 300);
    return () => clearTimeout(t);
  }, [search, status, router]);

  const tabHref = (s: OrderStatus | null) => {
    const params = new URLSearchParams();
    if (s) params.set("status", s);
    if (q.trim()) params.set("q", q.trim());
    const qs = params.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <SearchIcon
            width={15}
            height={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, name, email, phone…"
            aria-label="Search orders"
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40"
          />
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-surface transition-colors hover:bg-ink-strong"
        >
          <PlusIcon width={14} height={14} /> New order
        </button>
      </div>

      <div role="tablist" aria-label="Order status filter" className="flex flex-wrap gap-2">
        <Link
          href={tabHref(null)}
          aria-current={!status ? "page" : undefined}
          className={[
            "rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] ring-1 transition-colors",
            !status
              ? "bg-ink text-surface ring-ink"
              : "bg-surface text-muted ring-border hover:text-ink",
          ].join(" ")}
        >
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={tabHref(s)}
            aria-current={status === s ? "page" : undefined}
            className={[
              "rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] ring-1 transition-colors",
              status === s
                ? "bg-ink text-surface ring-ink"
                : "bg-surface text-muted ring-border hover:text-ink",
            ].join(" ")}
          >
            {ORDER_TAB_LABELS[s]}
          </Link>
        ))}
      </div>

      <OrderFormModal open={formOpen} products={products} onClose={() => setFormOpen(false)} />
    </div>
  );
}
