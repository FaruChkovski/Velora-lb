"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { productKind, type Product, type ProductKind } from "@/lib/products";

const PAGE_SIZE = 12;

type SortKey =
  | "featured"
  | "name-asc"
  | "name-desc"
  | "price-asc"
  | "price-desc";

type Category = "all" | ProductKind;

const CATEGORIES: Category[] = ["all", "frames", "lenses", "solutions"];

const CATEGORY_LABELS: Record<Category, string> = {
  all: "All",
  frames: "Sunglasses",
  lenses: "Contact lenses",
  solutions: "Solutions",
};

const SORT_LABELS: Record<SortKey, string> = {
  featured: "Featured",
  "name-asc": "Name A–Z",
  "name-desc": "Name Z–A",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
};

export function ProductsExplorer({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const [sort, setSort] = useState<SortKey>("featured");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const counts = useMemo(() => {
    const total: Record<Category, number> = {
      all: products.length,
      frames: 0,
      lenses: 0,
      solutions: 0,
    };
    for (const product of products) {
      total[productKind(product)] += 1;
    }
    return total;
  }, [products]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const inCategory =
      category === "all"
        ? products
        : products.filter((product) => productKind(product) === category);

    const matches = needle
      ? inCategory.filter((product) =>
          `${product.name} ${product.meta ?? ""} ${product.barcode ?? ""} ${(product.variants ?? []).map((v) => v.label).join(" ")}`
            .toLowerCase()
            .includes(needle),
        )
      : inCategory;

    if (sort === "featured") return matches;

    if (sort === "price-asc" || sort === "price-desc") {
      const byPrice = [...matches].sort((a, b) => a.price - b.price);
      return sort === "price-asc" ? byPrice : byPrice.reverse();
    }

    const sorted = [...matches].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
    );
    return sort === "name-asc" ? sorted : sorted.reverse();
  }, [products, query, sort, category]);

  const shown = filtered.slice(0, visible);
  const remaining = filtered.length - shown.length;

  function updateQuery(value: string) {
    setQuery(value);
    setVisible(PAGE_SIZE);
  }

  function updateCategory(value: Category) {
    setCategory(value);
    setVisible(PAGE_SIZE);
  }

  function updateSort(value: SortKey) {
    setSort(value);
    setVisible(PAGE_SIZE);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((value) => {
          const active = category === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => updateCategory(value)}
              aria-pressed={active}
              className={[
                "inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors",
                active
                  ? "border-ink bg-ink text-surface christmas:border-[#b3122a] christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
                  : "border-border bg-surface text-ink hover:border-ink/30",
              ].join(" ")}
            >
              {CATEGORY_LABELS[value]}
              <span className={active ? "text-surface/60" : "text-muted"}>
                {counts[value]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <SearchIcon
            width={17}
            height={17}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <input
            id="product-search"
            type="search"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder="Search products by name…"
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
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </p>
          <label htmlFor="product-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="product-sort"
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
                Load more products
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
            <p className="font-display text-2xl text-ink">No products found</p>
            <p className="mt-1 text-sm text-muted">
              Nothing matches your search. Try a different name or category.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              updateQuery("");
              updateCategory("all");
            }}
            className="inline-flex items-center rounded-full bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-surface christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
