import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { getProducts } from "@/lib/admin/queries";
import { ProductTable } from "@/components/admin/ProductTable";
import { SearchIcon } from "@/components/icons";

export const instant = false;

export const metadata: Metadata = { title: "Catalog — Frames" };

type Props = { searchParams: Promise<{ q?: string; new?: string }> };

export default async function AdminFramesPage({ searchParams }: Props) {
  await connection();
  const { q, new: isNew } = await searchParams;
  const query = q?.trim() ?? "";
  const products = await getProducts("frames", { q: query || undefined });

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Catalog</p>
        <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">Frames</h1>
        <p className="mt-2 text-sm text-muted">
          {products.length} frames{query ? <> matching “<span className="font-medium text-ink">{query}</span>”</> : null}.
          Inactive frames disappear from the storefront immediately.
        </p>
      </header>

      <form method="get" action="/admin/products/frames" className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <SearchIcon width={15} height={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search name or SKU…"
            aria-label="Search frames"
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink/40"
          />
        </div>
        <button type="submit" className="rounded-full border border-border bg-surface px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink hover:bg-background-alt">
          Search
        </button>
        {query ? (
          <Link href="/admin/products/frames" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted underline underline-offset-4 hover:text-ink">
            Clear
          </Link>
        ) : null}
      </form>

      <ProductTable
        products={products}
        group="frames"
        initialNew={isNew === "1"}
        emptyTitle={query ? "No frames match" : "No frames yet"}
      />
    </div>
  );
}
