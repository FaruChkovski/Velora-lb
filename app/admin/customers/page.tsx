import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { getCustomers } from "@/lib/admin/queries";
import { CustomerTable } from "@/components/admin/CustomerTable";
import { SearchIcon } from "@/components/icons";

export const instant = false;

export const metadata: Metadata = { title: "Customers" };

type Props = { searchParams: Promise<{ q?: string }> };

export default async function AdminCustomersPage({ searchParams }: Props) {
  await connection();
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const customers = await getCustomers({ q: query || undefined });

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">People</p>
        <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">Customers</h1>
        <p className="mt-2 text-sm text-muted">
          {customers.length} customers — registered accounts plus everyone who has ordered.
          Click a customer to see their orders. Wishlist isn’t tracked yet, so that column shows “—”.
        </p>
      </header>

      <form method="get" action="/admin/customers" className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <SearchIcon width={15} height={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search name, email, phone…"
            aria-label="Search customers"
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink/40"
          />
        </div>
        <button type="submit" className="rounded-full border border-border bg-surface px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink hover:bg-background-alt">
          Search
        </button>
        {query ? (
          <Link href="/admin/customers" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted underline underline-offset-4 hover:text-ink">
            Clear
          </Link>
        ) : null}
      </form>

      <CustomerTable customers={customers} />
    </div>
  );
}
