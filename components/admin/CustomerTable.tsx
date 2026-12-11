import Link from "next/link";
import type { CustomerDto } from "@/lib/admin/queries";
import { formatCents, formatExpiry } from "@/lib/format";
import { EmptyState } from "@/components/admin/EmptyState";

export function CustomerTable({ customers }: { customers: CustomerDto[] }) {
  if (customers.length === 0) {
    return (
      <EmptyState
        title="No customers yet"
        copy="Registered users and order customers will appear here."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-card bg-surface ring-1 ring-ink/5">
      <table className="w-full min-w-[760px] text-left text-sm">
        <caption className="sr-only">Customers</caption>
        <thead>
          <tr className="border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted">
            <th scope="col" className="sticky left-0 bg-surface px-5 py-3.5 font-semibold">Customer</th>
            <th scope="col" className="px-4 py-3.5 font-semibold">Provider</th>
            <th scope="col" className="px-4 py-3.5 font-semibold">Orders</th>
            <th scope="col" className="px-4 py-3.5 font-semibold">Lifetime spend</th>
            <th scope="col" className="px-4 py-3.5 font-semibold">Wishlist</th>
            <th scope="col" className="px-5 py-3.5 font-semibold">Last active</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {customers.map((c) => (
            <tr key={c.key} className="transition-colors hover:bg-background-alt/60">
              <th scope="row" className="sticky left-0 bg-surface px-5 py-3.5">
                <Link
                  href={`/admin/orders?q=${encodeURIComponent(c.email)}`}
                  className="block font-medium text-ink hover:text-accent"
                >
                  {c.name}
                </Link>
                <span className="block text-xs text-muted">{c.email}</span>
                {c.phone ? <span className="block text-xs text-muted">{c.phone}</span> : null}
              </th>
              <td className="px-4 py-3.5 text-muted">{c.provider}</td>
              <td className="px-4 py-3.5 text-ink">{c.orderCount}</td>
              <td className="px-4 py-3.5 font-medium text-ink">{formatCents(c.lifetimeCents)}</td>
              <td className="px-4 py-3.5 text-muted" title="Wishlist is not tracked yet">
                —
              </td>
              <td className="px-5 py-3.5 text-muted">
                {c.lastActiveAt ? formatExpiry(c.lastActiveAt.slice(0, 10)) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
