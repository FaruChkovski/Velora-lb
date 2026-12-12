import Link from "next/link";
import { AutoSelect } from "@/components/AutoSelect";
import { GridIcon, ListIcon, SearchIcon } from "@/components/icons";
import { LENS_TYPE_LABELS } from "@/lib/admin/labels";
import {
  adminParamsToRecord,
  buildHref,
  ADMIN_DEFAULTS,
  type AdminProductParams,
} from "@/lib/pagination";
import { LOW_STOCK_THRESHOLD } from "@/lib/admin/constants";
import type { AdminProductFacets, ProductGroup } from "@/lib/admin/queries";

const segmentClass = (active: boolean) =>
  [
    "rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] ring-1 transition-colors",
    active
      ? "bg-ink text-surface ring-ink"
      : "bg-surface text-muted ring-border hover:text-ink",
  ].join(" ");

function GroupLabel({ children }: { children: string }) {
  return (
    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
      {children}
    </span>
  );
}

/** Shared admin catalog filter bar: search, status/stock/expiry segments,
 *  on-sale toggle, facet checkboxes, view toggle and per-page select. */
export function ProductFilterBar({
  group,
  basePath,
  params,
  facets,
}: {
  group: ProductGroup;
  basePath: string;
  params: AdminProductParams;
  facets: AdminProductFacets;
}) {
  const record = adminParamsToRecord(params);
  const hrefFor = (overrides: Parameters<typeof buildHref>[2]) =>
    buildHref(basePath, record, overrides, { defaults: ADMIN_DEFAULTS });

  const searchPreserved = Object.entries(record).filter(
    ([k]) => k !== "q" && k !== "page",
  );
  const facetKey = group === "frames" ? "material" : "lensType";
  const facetPreserved = Object.entries(record).filter(
    ([k]) => k !== facetKey && k !== "page",
  );
  const facetOptions =
    group === "frames"
      ? facets.materials.map((f) => ({
          value: f.value,
          label: f.value,
          count: f.count,
          checked: params.material.includes(f.value),
        }))
      : facets.lensTypes.map((f) => ({
          value: f.value,
          label: LENS_TYPE_LABELS[f.value] ?? f.value,
          count: f.count,
          checked: params.lensType.includes(f.value),
        }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <form
          method="get"
          action={basePath}
          className="flex min-w-52 flex-1 items-center gap-3 sm:max-w-md"
        >
          <div className="relative flex-1">
            <SearchIcon
              width={15}
              height={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              name="q"
              defaultValue={params.q}
              placeholder="Search name or SKU…"
              aria-label={group === "frames" ? "Search frames" : "Search lens care"}
              className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink/40"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-full border border-border bg-surface px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink hover:bg-background-alt"
          >
            Search
          </button>
          {searchPreserved.map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))}
        </form>
        {params.q ? (
          <Link
            href={basePath}
            className="text-xs font-semibold uppercase tracking-[0.14em] text-muted underline underline-offset-4 hover:text-ink"
          >
            Clear
          </Link>
        ) : null}

        <div
          role="group"
          aria-label="View"
          className="ml-auto inline-flex items-center gap-1 rounded-full border border-border bg-surface p-1"
        >
          <Link
            href={hrefFor({ view: "table" })}
            aria-pressed={params.view === "table"}
            aria-current={params.view === "table" ? "true" : undefined}
            className={[
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
              params.view === "table"
                ? "bg-ink text-surface"
                : "text-muted hover:text-ink",
            ].join(" ")}
          >
            <ListIcon width={14} height={14} />
            Table
          </Link>
          <Link
            href={hrefFor({ view: "grid" })}
            aria-pressed={params.view === "grid"}
            aria-current={params.view === "grid" ? "true" : undefined}
            className={[
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
              params.view === "grid"
                ? "bg-ink text-surface"
                : "text-muted hover:text-ink",
            ].join(" ")}
          >
            <GridIcon width={14} height={14} />
            Grid
          </Link>
        </div>

        <AutoSelect
          id="admin-per-page"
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
          defaults={ADMIN_DEFAULTS}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <span className="inline-flex flex-wrap items-center gap-2">
          <GroupLabel>Status</GroupLabel>
          <span role="group" aria-label="Status filter" className="inline-flex flex-wrap gap-1.5">
            {(
              [
                ["all", "All"],
                ["active", "Active"],
                ["inactive", "Inactive"],
              ] as const
            ).map(([value, label]) => (
              <Link
                key={value}
                href={hrefFor({ status: value === "all" ? null : value })}
                aria-current={params.status === value ? "page" : undefined}
                className={segmentClass(params.status === value)}
              >
                {label}
              </Link>
            ))}
          </span>
        </span>

        <span className="inline-flex flex-wrap items-center gap-2">
          <GroupLabel>Stock</GroupLabel>
          <span role="group" aria-label="Stock filter" className="inline-flex flex-wrap gap-1.5">
            {(
              [
                ["all", "All"],
                ["in", "In stock"],
                ["low", `Low (≤${LOW_STOCK_THRESHOLD})`],
                ["out", "Out"],
              ] as const
            ).map(([value, label]) => (
              <Link
                key={value}
                href={hrefFor({ stock: value === "all" ? null : value })}
                aria-current={params.stock === value ? "page" : undefined}
                className={segmentClass(params.stock === value)}
              >
                {label}
              </Link>
            ))}
          </span>
        </span>

        <Link
          href={hrefFor({ onSale: params.onSale ? null : "1" })}
          aria-pressed={params.onSale}
          className={segmentClass(params.onSale)}
        >
          On sale
        </Link>

        {group === "lensCare" ? (
          <span className="inline-flex flex-wrap items-center gap-2">
            <GroupLabel>Expiry</GroupLabel>
            <span role="group" aria-label="Expiry filter" className="inline-flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "All"],
                  ["safe", "Safe"],
                  ["expiring", "Expiring"],
                  ["expired", "Expired"],
                ] as const
              ).map(([value, label]) => (
                <Link
                  key={value}
                  href={hrefFor({ expiry: value === "all" ? null : value })}
                  aria-current={params.expiry === value ? "page" : undefined}
                  className={segmentClass(params.expiry === value)}
                >
                  {label}
                </Link>
              ))}
            </span>
          </span>
        ) : null}
      </div>

      {facetOptions.length > 0 ? (
        <form method="get" action={basePath} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {facetPreserved.map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))}
          <GroupLabel>{group === "frames" ? "Material" : "Lens type"}</GroupLabel>
          {facetOptions.map((option, index) => {
            const inputId = `admin-${facetKey}-${index}`;
            return (
              <label key={option.value} htmlFor={inputId} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  id={inputId}
                  type="checkbox"
                  name={facetKey}
                  value={option.value}
                  defaultChecked={option.checked}
                  className="h-4 w-4 accent-ink"
                />
                {option.label}
                <span className="text-xs text-muted">{option.count}</span>
              </label>
            );
          })}
          <button
            type="submit"
            className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-background-alt"
          >
            Apply
          </button>
        </form>
      ) : null}
    </div>
  );
}
