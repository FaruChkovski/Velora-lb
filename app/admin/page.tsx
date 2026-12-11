import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { getOverview } from "@/lib/admin/queries";
import { formatCents, formatExpiry } from "@/lib/format";
import { StatCard } from "@/components/admin/StatCard";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { ExpiryBadge } from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/admin/EmptyState";
import { AlertIcon, CheckIcon } from "@/components/icons";

export const instant = false;

export const metadata: Metadata = { title: "Overview" };

function deltaLabel(pct: number | null): string {
  if (pct === null) return "No prior period to compare yet.";
  const sign = pct >= 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}% vs prior 30 days`;
}

export default async function AdminOverviewPage() {
  await connection();
  const data = await getOverview();
  const activeTotal =
    data.activeCounts.PENDING + data.activeCounts.CONFIRMED + data.activeCounts.SHIPPED;

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Velora Admin</p>
        <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">Overview</h1>
        <p className="mt-2 text-sm text-muted">
          Tripoli studio at a glance — revenue, orders, stock and expiry.
        </p>
      </header>

      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue · 30d"
          value={formatCents(data.revenue30Cents)}
          subtext={deltaLabel(data.revenueDeltaPct)}
        />
        <StatCard
          label="Active Orders"
          value={String(activeTotal)}
          subtext={`Pending ${data.activeCounts.PENDING} · Processing ${data.activeCounts.CONFIRMED} · Dispatched ${data.activeCounts.SHIPPED}`}
        >
          <p className="mt-1 text-xs text-muted">
            Tripoli {data.activeByDestination.TRIPOLI} · Worldwide {data.activeByDestination.WORLDWIDE}
          </p>
        </StatCard>
        <StatCard
          label="Low Stock & Expiry"
          value={`${data.lowStockCount} low · ${data.expiringCount + data.expiredCount} expiring`}
        >
          <p className="mt-2 flex flex-wrap gap-3 text-xs">
            <Link href="/admin/products/frames" className="font-medium text-accent underline underline-offset-4">
              Review frames
            </Link>
            <Link href="/admin/products/lens-care?expiry=expiring" className="font-medium text-accent underline underline-offset-4">
              Review expiry
            </Link>
            {data.expiredCount > 0 ? (
              <span className="text-accent">({data.expiredCount} already expired)</span>
            ) : null}
          </p>
        </StatCard>
        <StatCard
          label="Free Shipping Conversion"
          value={data.freeShippingPct === null ? "—" : `${data.freeShippingPct.toFixed(1)}%`}
          subtext="Share of orders (30d) at $75 or more."
        />
      </section>

      <RevenueChart data={data.chart} />

      <section aria-labelledby="recent-orders-heading" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Latest</p>
            <h2 id="recent-orders-heading" className="mt-1 font-display text-3xl text-ink">Recent orders</h2>
          </div>
          <Link
            href="/admin/orders"
            className="shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-ink underline decoration-border-strong decoration-2 underline-offset-4 hover:text-accent"
          >
            View all orders
          </Link>
        </div>
        <OrdersTable
          orders={data.recentOrders}
          emptyTitle="No orders yet"
          emptyCopy="Recent orders will show up here."
        />
      </section>

      <section aria-labelledby="watchlist-heading" className="space-y-4">
        <div>
          <p className="eyebrow">Urgent</p>
          <h2 id="watchlist-heading" className="mt-1 font-display text-3xl text-ink">Urgent watchlist</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article className="rounded-card bg-surface p-5 ring-1 ring-ink/5">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-ink">
              <AlertIcon width={16} height={16} className="text-accent" /> Low stock frames
            </h3>
            {data.lowStockFrames.length === 0 ? (
              <p className="mt-4 inline-flex items-center gap-2 text-sm text-muted">
                <CheckIcon width={15} height={15} className="text-accent" /> All clear — stock looks healthy.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {data.lowStockFrames.slice(0, 8).map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    {p.images[0] ? (
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-background ring-1 ring-ink/5">
                        <Image src={p.images[0]} alt="" fill sizes="44px" className="object-contain p-1.5" />
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                      <span className="block text-xs text-muted">{p.id}</span>
                    </span>
                    <span className={p.stockQty === 0 ? "text-sm font-semibold text-accent" : "text-sm text-ink"}>
                      {p.stockQty === 0 ? "Out of stock" : `${p.stockQty} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-card bg-surface p-5 ring-1 ring-ink/5">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-ink">
              <AlertIcon width={16} height={16} className="text-accent" /> Lens care expiring
            </h3>
            {data.expiringLensCare.length === 0 ? (
              <p className="mt-4 inline-flex items-center gap-2 text-sm text-muted">
                <CheckIcon width={15} height={15} className="text-accent" /> All clear — nothing expires within 6 months.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {data.expiringLensCare.slice(0, 8).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                      <span className="block text-xs text-muted">
                        Expires {p.expiresAt ? formatExpiry(p.expiresAt) : "—"}
                      </span>
                    </span>
                    {p.expiry ? <ExpiryBadge state={p.expiry} /> : null}
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </section>

      {data.lowStockFrames.length === 0 && data.expiringLensCare.length === 0 ? (
        <EmptyState title="All clear" copy="No low stock and no lens care expiring within six months." />
      ) : null}
    </div>
  );
}
