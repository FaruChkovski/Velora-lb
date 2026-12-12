import Link from "next/link";
import { AutoSelect } from "@/components/AutoSelect";
import { CloseIcon, GridIcon, ListIcon, SearchIcon } from "@/components/icons";
import { Pagination } from "@/components/Pagination";
import { ProductCard } from "@/components/ProductCard";
import { ProductListCard } from "@/components/ProductListCard";
import {
  FilterPanel,
  activeShopFilterCount,
} from "@/components/shop/FilterPanel";
import { MobileFilterDrawer } from "@/components/shop/MobileFilterDrawer";
import { SearchInput } from "@/components/shop/SearchInput";
import {
  buildHref,
  shopParamsToRecord,
  showingRange,
  SHOP_DEFAULTS,
  type ShopParams,
} from "@/lib/pagination";
import { LENS_TYPE_LABELS, type LensTypeValue } from "@/lib/products";
import type { ShopQueryResult, ShopPreset } from "@/lib/shop/query";

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const CATEGORY_LABELS: Record<ShopParams["category"], string> = {
  all: "All",
  frames: "Sunglasses",
  lenses: "Contact lenses",
  solutions: "Solutions",
};

export function ShopExplorer({
  result,
  params,
  basePath,
  preset,
}: {
  result: ShopQueryResult;
  params: ShopParams;
  basePath: string;
  preset?: ShopPreset;
}) {
  const record = shopParamsToRecord(params);
  const activeCount = activeShopFilterCount(params, preset);
  const badge = preset === "new-arrivals" ? "New" : undefined;
  const range = showingRange(result.page, result.perPage, result.total);

  const chips: Array<{ key: string; label: string; href: string }> = [];
  const chip = (key: string, label: string, overrides: Parameters<typeof buildHref>[2]) =>
    chips.push({
      key,
      label,
      href: buildHref(basePath, record, overrides, {
        defaults: SHOP_DEFAULTS,
      }),
    });

  if (params.q) chip("q", `Search: ${params.q}`, { q: null });
  if (preset === undefined && params.category !== "all") {
    chip("category", CATEGORY_LABELS[params.category], { category: null });
  }
  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    const label =
      params.minPrice !== undefined && params.maxPrice !== undefined
        ? `$${params.minPrice}–$${params.maxPrice}`
        : params.minPrice !== undefined
          ? `From $${params.minPrice}`
          : `Up to $${params.maxPrice}`;
    chip("price", label, { minPrice: null, maxPrice: null });
  }
  if (params.inStock) chip("inStock", "In stock", { inStock: null });
  if (params.onSale) chip("onSale", "On sale", { onSale: null });
  if (params.expiringSoon)
    chip("expiringSoon", "Expiring soon", { expiringSoon: null });
  for (const material of params.material) {
    chip(`material-${material}`, material, {
      material: params.material.filter((m) => m !== material),
    });
  }
  for (const lensType of params.lensType) {
    chip(`lensType-${lensType}`, LENS_TYPE_LABELS[lensType as LensTypeValue], {
      lensType: params.lensType.filter((t) => t !== lensType),
    });
  }

  const viewLinkClass = (active: boolean) =>
    [
      "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
      active
        ? "bg-ink text-surface christmas:bg-white christmas:text-[#b3122a]"
        : "text-muted hover:text-ink",
    ].join(" ");

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-24 hidden lg:block">
        <FilterPanel
          basePath={basePath}
          params={params}
          facets={result.facets}
          categoryCounts={result.categoryCounts}
          preset={preset}
          idPrefix="desktop-filters-"
        />
      </aside>

      <div className="min-w-0">
        <div
          id="shop-results"
          className="flex scroll-mt-28 flex-col gap-4 rounded-2xl border border-border bg-surface p-3"
        >
          <SearchInput
            basePath={basePath}
            initialQ={params.q}
            currentParams={record}
            defaults={SHOP_DEFAULTS}
          />
          <div className="flex flex-wrap items-center gap-3 px-1">
            <MobileFilterDrawer activeCount={activeCount}>
              <FilterPanel
                basePath={basePath}
                params={params}
                facets={result.facets}
                categoryCounts={result.categoryCounts}
                preset={preset}
                idPrefix="mobile-filters-"
              />
            </MobileFilterDrawer>
            <p className="text-xs text-muted" aria-live="polite">
              {result.total} {result.total === 1 ? "product" : "products"}
            </p>
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <AutoSelect
                id="product-sort"
                label="Sort"
                paramName="sort"
                value={params.sort}
                options={SORT_OPTIONS}
                basePath={basePath}
                currentParams={record}
                defaults={SHOP_DEFAULTS}
              />
              <AutoSelect
                id="product-per-page"
                label="Per page"
                paramName="perPage"
                value={String(params.perPage)}
                options={[
                  { value: "12", label: "12" },
                  { value: "24", label: "24" },
                  { value: "48", label: "48" },
                ]}
                basePath={basePath}
                currentParams={record}
                defaults={SHOP_DEFAULTS}
              />
              <div
                role="group"
                aria-label="View"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background p-1"
              >
                <Link
                  href={buildHref(basePath, record, { view: "grid" }, { defaults: SHOP_DEFAULTS })}
                  aria-pressed={params.view === "grid"}
                  aria-current={params.view === "grid" ? "true" : undefined}
                  className={viewLinkClass(params.view === "grid")}
                >
                  <GridIcon width={15} height={15} />
                  Grid
                </Link>
                <Link
                  href={buildHref(basePath, record, { view: "list" }, { defaults: SHOP_DEFAULTS })}
                  aria-pressed={params.view === "list"}
                  aria-current={params.view === "list" ? "true" : undefined}
                  className={viewLinkClass(params.view === "list")}
                >
                  <ListIcon width={15} height={15} />
                  List
                </Link>
              </div>
            </div>
          </div>
        </div>

        {chips.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Active filters
            </span>
            {chips.map((chipItem) => (
              <Link
                key={chipItem.key}
                href={chipItem.href}
                aria-label={`Remove filter ${chipItem.label}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink/30"
              >
                {chipItem.label}
                <CloseIcon width={11} height={11} />
              </Link>
            ))}
            <Link
              href={basePath}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Clear all
            </Link>
          </div>
        ) : null}

        {result.items.length > 0 ? (
          <>
            {params.view === "list" ? (
              <div className="mt-8 flex flex-col gap-4">
                {result.items.map((product) => (
                  <ProductListCard
                    key={product.id}
                    product={product}
                    badge={badge}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} badge={badge} />
                ))}
              </div>
            )}

            <div className="mt-10 flex flex-col items-center gap-4">
              <p className="text-xs text-muted">
                Showing {range.from}–{range.to} of {result.total}{" "}
                {result.total === 1 ? "product" : "products"}
              </p>
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                basePath={basePath}
                params={record}
                anchorId="shop-results"
                defaults={SHOP_DEFAULTS}
              />
            </div>
          </>
        ) : (
          <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border-strong bg-surface/60 px-6 py-16 text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-background-alt text-ink">
              <SearchIcon width={22} height={22} />
            </span>
            <div>
              <p className="font-display text-2xl text-ink">No products found</p>
              <p className="mt-1 text-sm text-muted">
                Nothing matches your filters. Try removing a filter or two.
              </p>
            </div>
            <Link
              href={basePath}
              className="inline-flex items-center rounded-full bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-surface christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
            >
              Clear filters
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
