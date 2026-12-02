"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { CloseIcon, SearchIcon } from "@/components/icons";
import type { Product } from "@/lib/products";

const PAGE_SIZE = 12;

type SortKey =
  | "featured"
  | "name-asc"
  | "name-desc"
  | "price-asc"
  | "price-desc";

const SORT_LABELS: Record<SortKey, string> = {
  featured: "Featured",
  "name-asc": "Name A–Z",
  "name-desc": "Name Z–A",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
};

export function ProductsExplorer({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = needle
      ? products.filter((product) => product.name.toLowerCase().includes(needle))
      : products;

    if (sort === "featured") return matches;

    if (sort === "price-asc" || sort === "price-desc") {
      const byPrice = [...matches].sort((a, b) => a.price - b.price);
      return sort === "price-asc" ? byPrice : byPrice.reverse();
    }

    const sorted = [...matches].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
    );
    return sort === "name-asc" ? sorted : sorted.reverse();
  }, [products, query, sort]);

  const shown = filtered.slice(0, visible);
  const remaining = filtered.length - shown.length;

  function updateQuery(value: string) {
    setQuery(value);
    setVisible(PAGE_SIZE);
  }

  function updateSort(value: SortKey) {
    setSort(value);
    setVisible(PAGE_SIZE);
  }

  return (
    <div>
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <SearchIcon
            width={17}
            height={17}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <label htmlFor="frame-search" className="sr-only">
            Search frames
          </label>
          <input
            id="frame-search"
            type="search"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder="Search frames by name or number…"
            className="w-full rounded-full border border-transparent bg-background py-3 pl-11 pr-10 text-sm text-ink outline-none transition-colors placeholder:text-muted/80 focus:border-ink/20 focus:bg-surface [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => updateQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-background-alt hover:text-ink"
            >
              <CloseIcon width={14} height={14} />
            </button>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 px-1 sm:justify-end">
          <p className="text-xs text-muted" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "frame" : "frames"}
          </p>
          <label htmlFor="frame-sort" className="sr-only">
            Sort frames
          </label>
          <select
            id="frame-sort"
            value={sort}
            onChange={(event) => updateSort(event.target.value as SortKey)}
            className="rounded-full border border-border bg-background px-4 py-2.5 text-xs font-medium text-ink outline-none transition-colors hover:border-ink/30 focus:border-ink/40"
          >
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {shown.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {remaining > 0 ? (
            <div className="mt-10 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => setVisible((count) => count + PAGE_SIZE)}
                className="inline-flex items-center justify-center rounded-full border border-ink px-8 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-surface"
              >
                Load more frames
              </button>
              <p className="text-xs text-muted">
                Showing {shown.length} of {filtered.length}
              </p>
            </div>
          ) : null}
        </>
      ) : (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border-strong bg-surface/60 px-6 py-16 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-background-alt text-ink">
            <SearchIcon width={22} height={22} />
          </span>
          <div>
            <p className="font-display text-2xl text-ink">No frames found</p>
            <p className="mt-1 text-sm text-muted">
              Nothing matches “{query}”. Try a different name or number.
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateQuery("")}
            className="inline-flex items-center rounded-full bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-surface"
          >
            Clear search
          </button>
        </div>
      )}
    </div>
  );
}
