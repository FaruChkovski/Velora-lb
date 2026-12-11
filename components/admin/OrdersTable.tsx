"use client";

import { useCallback, useState } from "react";
import type { OrderDto } from "@/lib/admin/queries";
import { formatCents, formatExpiry } from "@/lib/format";
import { DestinationPill, StatusBadge } from "@/components/admin/StatusBadge";
import { OrderDrawer } from "@/components/admin/OrderDrawer";
import { EmptyState } from "@/components/admin/EmptyState";

export function OrdersTable({
  orders,
  emptyTitle = "No orders yet",
  emptyCopy = "Orders will appear here as they come in.",
}: {
  orders: OrderDto[];
  emptyTitle?: string;
  emptyCopy?: string;
}) {
  const [selected, setSelected] = useState<OrderDto | null>(null);
  const close = useCallback(() => setSelected(null), []);

  if (orders.length === 0) return <EmptyState title={emptyTitle} copy={emptyCopy} />;

  return (
    <>
      <div className="overflow-x-auto rounded-card bg-surface ring-1 ring-ink/5">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Orders</caption>
          <thead>
            <tr className="border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted">
              <th scope="col" className="sticky left-0 bg-surface px-5 py-3.5 font-semibold">Order</th>
              <th scope="col" className="px-4 py-3.5 font-semibold">Customer</th>
              <th scope="col" className="px-4 py-3.5 font-semibold">Destination</th>
              <th scope="col" className="px-4 py-3.5 font-semibold">Items</th>
              <th scope="col" className="px-4 py-3.5 font-semibold">Total</th>
              <th scope="col" className="px-4 py-3.5 font-semibold">Status</th>
              <th scope="col" className="px-5 py-3.5 text-right font-semibold">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((order) => (
              <tr key={order.id} className="transition-colors hover:bg-background-alt/60">
                <th scope="row" className="sticky left-0 bg-surface px-5 py-3.5 font-semibold text-ink">
                  <span className="block">{order.code}</span>
                  <span className="block text-xs font-normal text-muted">
                    {formatExpiry(order.createdAt.slice(0, 10))}
                  </span>
                </th>
                <td className="px-4 py-3.5">
                  <span className="block font-medium text-ink">{order.customerName}</span>
                  <span className="block text-xs text-muted">{order.customerEmail}</span>
                </td>
                <td className="px-4 py-3.5">
                  <DestinationPill destination={order.destination} />
                </td>
                <td className="max-w-44 truncate px-4 py-3.5 text-muted">{order.itemSummary}</td>
                <td className="px-4 py-3.5 font-medium text-ink">
                  {formatCents(order.totalCents)}
                  {order.freeShipping ? (
                    <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                      Free ship
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge status={order.status} />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => setSelected(order)}
                    className="rounded-full border border-border bg-background px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-ink hover:text-surface"
                  >
                    Inspect
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <OrderDrawer order={selected} onClose={close} />
    </>
  );
}
