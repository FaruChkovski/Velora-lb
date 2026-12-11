import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { getProducts } from "@/lib/admin/queries";
import type { ExpiryState } from "@/lib/admin/labels";
import { ProductTable } from "@/components/admin/ProductTable";
import { SearchIcon } from "@/components/icons";

export const instant = false;

export const metadata: Metadata = { title: "Catalog — Lens Care" };

type Props = { searchParams: Promise<{ q?: string; new?: string; expiry?: string }> };

const EXPIRY_FILTERS: Array<{ value: ExpiryState | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "safe", label: "Safe" },
  { value: "expiring", label: "Expiring" },
  { value: "expired", label: "Expired" },
];

export default async function AdminLensCarePage({ searchParams }: Props) {
  await connection();
  const { q, new: isNew, expiry: rawExpiry } = await searchParams;
  const query = q?.trim() ?? "";
  const expiry: ExpiryState | "all" =
    rawExpiry === "safe" || rawExpiry === "expiring" || rawExpiry === "expired"
      ? rawExpiry
      : "all";

  const products = await getProducts("lensCare", {
    q: query || undefined,
    expiry,
  });

  const hrefFor = (value: ExpiryState | "all") => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (value !== "all") params.set("expiry", value);
    const qs = params.toString();
    return qs ? `/admin/products/lens-care?${qs}` : "/admin/products/lens-care";
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Catalog</p>
        <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">Lens Care</h1>
        <p className="mt-2 text-sm text-muted">
          {products.length} products. Admin badges use a 6-month window; the storefront keeps its
          own 60-day “Expires soon” label, and expired stock is hidden from the shop.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <form method="get" action="/admin/products/lens-care" className="relative min-w-52 flex-1 sm:max-w-xs">
          <SearchIcon width={15} height={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search name or SKU…"
            aria-label="Search lens care"
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink/40"
          />
          {expiry !== "all" ? <input type="hidden" name="expiry" value={expiry} /> : null}
        </form>

        <div role="group" aria-label="Expiry filter" className="flex flex-wrap gap-2">
          {EXPIRY_FILTERS.map((f) => (
            <Link
              key={f.value}
              href={hrefFor(f.value)}
              aria-current={expiry === f.value ? "page" : undefined}
              className={[
                "rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] ring-1 transition-colors",
                expiry === f.value
                  ? "bg-ink text-surface ring-ink"
                  : "bg-surface text-muted ring-border hover:text-ink",
              ].join(" ")}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </div>

      <ProductTable
        products={products}
        group="lensCare"
        initialNew={isNew === "1"}
        emptyTitle={query || expiry !== "all" ? "No lens care matches" : "No lens care yet"}
      />
    </div>
  );
}
