import { connection } from "next/server";
import type { Metadata } from "next";
import type { OrderStatus } from "@prisma/client";
import { getOrders, getProducts } from "@/lib/admin/queries";
import { ORDER_STATUSES } from "@/lib/admin/labels";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { OrdersToolbar } from "@/components/admin/OrdersToolbar";

export const instant = false;

export const metadata: Metadata = { title: "Orders" };

type Props = { searchParams: Promise<{ status?: string; q?: string }> };

function parseStatus(raw?: string): OrderStatus | null {
  return raw && (ORDER_STATUSES as string[]).includes(raw)
    ? (raw as OrderStatus)
    : null;
}

export default async function AdminOrdersPage({ searchParams }: Props) {
  await connection();
  const { status: rawStatus, q } = await searchParams;
  const status = parseStatus(rawStatus);
  const query = q?.trim() ?? "";

  const [orders, frames, lensCareProducts] = await Promise.all([
    getOrders({ status, q: query || undefined }),
    getProducts("frames"),
    getProducts("lensCare"),
  ]);
  const products = [...frames, ...lensCareProducts].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Orders</p>
          <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">Orders</h1>
          <p className="mt-2 text-sm text-muted">
            {orders.length} {orders.length === 1 ? "order" : "orders"}
            {query ? (
              <>
                {" "}matching “<span className="font-medium text-ink">{query}</span>”
              </>
            ) : null}
          </p>
        </div>
      </header>

      <OrdersToolbar status={status} q={query} products={products} />

      <OrdersTable
        orders={orders}
        emptyTitle={query || status ? "No orders match" : "No orders yet"}
        emptyCopy={
          query || status
            ? "Try another search or status filter."
            : "Create the first order with “New order”."
        }
      />
    </div>
  );
}
