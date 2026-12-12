import Link from "next/link";
import {
  shopParamsToRecord,
  type ShopParams,
} from "@/lib/pagination";
import { LENS_TYPE_LABELS } from "@/lib/products";
import type {
  CategoryCounts,
  FacetCount,
  ShopPreset,
} from "@/lib/shop/query";

const CATEGORY_OPTIONS: Array<{
  value: ShopParams["category"];
  label: string;
}> = [
  { value: "all", label: "All" },
  { value: "frames", label: "Sunglasses" },
  { value: "lenses", label: "Contact lenses" },
  { value: "solutions", label: "Solutions" },
];

const PANEL_MANAGED_KEYS = new Set([
  "category",
  "minPrice",
  "maxPrice",
  "inStock",
  "onSale",
  "expiringSoon",
  "material",
  "lensType",
]);

export function hasActiveShopFilters(
  params: ShopParams,
  preset?: ShopPreset,
): boolean {
  return (
    (preset === undefined && params.category !== "all") ||
    params.minPrice !== undefined ||
    params.maxPrice !== undefined ||
    params.inStock ||
    params.onSale ||
    params.expiringSoon ||
    params.material.length > 0 ||
    params.lensType.length > 0
  );
}

export function activeShopFilterCount(
  params: ShopParams,
  preset?: ShopPreset,
): number {
  let count = 0;
  if (preset === undefined && params.category !== "all") count += 1;
  if (params.minPrice !== undefined || params.maxPrice !== undefined)
    count += 1;
  if (params.inStock) count += 1;
  if (params.onSale) count += 1;
  if (params.expiringSoon) count += 1;
  count += params.material.length;
  count += params.lensType.length;
  return count;
}

const headingClass =
  "text-[11px] font-semibold uppercase tracking-[0.16em] text-ink";
const labelClass = "flex cursor-pointer items-center gap-2.5 text-sm text-ink";
const inputClass =
  "w-full rounded-full border border-border bg-background px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40";

/** Server-rendered filter form. Rendered twice (sidebar + drawer) with a
 *  unique `idPrefix` per instance to avoid duplicate IDs. */
export function FilterPanel({
  basePath,
  params,
  facets,
  categoryCounts,
  preset,
  idPrefix = "",
}: {
  basePath: string;
  params: ShopParams;
  facets: { materials: FacetCount[]; lensTypes: FacetCount[] };
  categoryCounts: CategoryCounts;
  preset?: ShopPreset;
  idPrefix?: string;
}) {
  const record = shopParamsToRecord(params);
  const preserved = Object.entries(record).filter(
    ([key]) => key !== "page" && !PANEL_MANAGED_KEYS.has(key),
  );
  const showMaterial =
    preset === "new-arrivals" ||
    params.category === "all" ||
    params.category === "frames";
  const showLensType =
    preset === undefined &&
    (params.category === "all" ||
      params.category === "lenses" ||
      params.category === "solutions");
  const showExpiringSoon =
    preset === undefined &&
    (params.category === "all" ||
      params.category === "lenses" ||
      params.category === "solutions");
  const active = hasActiveShopFilters(params, preset);

  const id = (name: string) => `${idPrefix}${name}`;

  return (
    <form method="get" action={basePath} className="space-y-7">
      {preserved.map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}

      {preset === undefined ? (
        <fieldset>
          <legend className={headingClass}>Category</legend>
          <div className="mt-3 space-y-2">
            {CATEGORY_OPTIONS.map((option) => (
              <label key={option.value} className={labelClass} htmlFor={id(`category-${option.value}`)}>
                <input
                  id={id(`category-${option.value}`)}
                  type="radio"
                  name="category"
                  value={option.value}
                  defaultChecked={params.category === option.value}
                  className="h-4 w-4 accent-ink"
                />
                <span className="flex-1">{option.label}</span>
                <span className="text-xs text-muted">
                  {categoryCounts[option.value]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <fieldset>
        <legend className={headingClass}>Price</legend>
        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1">
            <label htmlFor={id("min-price")} className="sr-only">
              Minimum price in USD
            </label>
            <input
              id={id("min-price")}
              type="number"
              name="minPrice"
              min={0}
              step={1}
              inputMode="decimal"
              placeholder="Min"
              defaultValue={params.minPrice ?? ""}
              className={inputClass}
            />
          </div>
          <span aria-hidden="true" className="text-muted">
            –
          </span>
          <div className="flex-1">
            <label htmlFor={id("max-price")} className="sr-only">
              Maximum price in USD
            </label>
            <input
              id={id("max-price")}
              type="number"
              name="maxPrice"
              min={0}
              step={1}
              inputMode="decimal"
              placeholder="Max"
              defaultValue={params.maxPrice ?? ""}
              className={inputClass}
            />
          </div>
        </div>
        {params.minPrice !== undefined || params.maxPrice !== undefined ? (
          <p className="mt-2 text-xs text-muted">
            {params.minPrice !== undefined
              ? `From $${params.minPrice}`
              : "Any minimum"}
            {" · "}
            {params.maxPrice !== undefined
              ? `Up to $${params.maxPrice}`
              : "any maximum"}
          </p>
        ) : null}
      </fieldset>

      <fieldset>
        <legend className={headingClass}>Availability &amp; offers</legend>
        <div className="mt-3 space-y-2">
          <label className={labelClass} htmlFor={id("in-stock")}>
            <input
              id={id("in-stock")}
              type="checkbox"
              name="inStock"
              value="1"
              defaultChecked={params.inStock}
              className="h-4 w-4 accent-ink"
            />
            In stock only
          </label>
          <label className={labelClass} htmlFor={id("on-sale")}>
            <input
              id={id("on-sale")}
              type="checkbox"
              name="onSale"
              value="1"
              defaultChecked={params.onSale}
              className="h-4 w-4 accent-ink"
            />
            On sale only
          </label>
          {showExpiringSoon ? (
            <label className={labelClass} htmlFor={id("expiring-soon")}>
              <input
                id={id("expiring-soon")}
                type="checkbox"
                name="expiringSoon"
                value="1"
                defaultChecked={params.expiringSoon}
                className="h-4 w-4 accent-ink"
              />
              Expiring soon
            </label>
          ) : null}
        </div>
      </fieldset>

      {showMaterial && facets.materials.length > 0 ? (
        <fieldset>
          <legend className={headingClass}>Material</legend>
          <div className="mt-3 space-y-2">
            {facets.materials.map((facet, index) => {
              const inputId = id(
                `material-${index}-${facet.value.replace(/[^a-z0-9]+/gi, "-")}`,
              );
              return (
                <label key={facet.value} className={labelClass} htmlFor={inputId}>
                  <input
                    id={inputId}
                    type="checkbox"
                    name="material"
                    value={facet.value}
                    defaultChecked={params.material.includes(facet.value)}
                    className="h-4 w-4 accent-ink"
                  />
                  <span className="flex-1">{facet.value}</span>
                  <span className="text-xs text-muted">{facet.count}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {showLensType && facets.lensTypes.length > 0 ? (
        <fieldset>
          <legend className={headingClass}>Lens type</legend>
          <div className="mt-3 space-y-2">
            {facets.lensTypes.map((facet) => {
              const inputId = id(`lens-type-${facet.value.toLowerCase()}-check`);
              return (
                <label key={facet.value} className={labelClass} htmlFor={inputId}>
                  <input
                    id={inputId}
                    type="checkbox"
                    name="lensType"
                    value={facet.value}
                    defaultChecked={params.lensType.includes(
                      facet.value as ShopParams["lensType"][number],
                    )}
                    className="h-4 w-4 accent-ink"
                  />
                  <span className="flex-1">
                    {LENS_TYPE_LABELS[
                      facet.value as keyof typeof LENS_TYPE_LABELS
                    ] ?? facet.value}
                  </span>
                  <span className="text-xs text-muted">{facet.count}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      <div className="flex flex-col gap-2">
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center rounded-full bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-surface transition-colors hover:bg-ink-strong christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
        >
          Apply filters
        </button>
        {active ? (
          <Link
            href={basePath}
            className="inline-flex w-full items-center justify-center rounded-full border border-border bg-surface px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink/30"
          >
            Clear all
          </Link>
        ) : null}
      </div>
    </form>
  );
}
