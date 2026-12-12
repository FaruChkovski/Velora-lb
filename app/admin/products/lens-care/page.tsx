import { connection } from "next/server";
import type { Metadata } from "next";
import { getProductFacets, getProductsPage } from "@/lib/admin/queries";
import { ProductFilterBar } from "@/components/admin/ProductFilterBar";
import { ProductTable } from "@/components/admin/ProductTable";
import { Pagination } from "@/components/Pagination";
import {
  ADMIN_DEFAULTS,
  adminParamsToRecord,
  parseAdminProductParams,
  showingRange,
  type RawSearchParams,
} from "@/lib/pagination";

export const instant = false;

export const metadata: Metadata = { title: "Catalog — Lens Care" };

type Props = { searchParams: Promise<RawSearchParams & { new?: string }> };

export default async function AdminLensCarePage({ searchParams }: Props) {
  await connection();
  const raw = await searchParams;
  const { new: isNew, ...rest } = raw;
  const params = parseAdminProductParams(rest);
  const [result, facets] = await Promise.all([
    getProductsPage("lensCare", params),
    getProductFacets("lensCare", params),
  ]);
  const record = adminParamsToRecord(params);
  const range = showingRange(result.page, result.perPage, result.total);
  const hasFilters =
    params.q !== "" ||
    params.expiry !== "all" ||
    params.status !== "all" ||
    params.stock !== "all" ||
    params.onSale ||
    params.lensType.length > 0;

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Catalog</p>
        <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">Lens Care</h1>
        <p className="mt-2 text-sm text-muted">
          {result.total} products. Admin badges use a 6-month window; the storefront keeps its
          own 60-day “Expires soon” label, and expired stock is hidden from the shop.
        </p>
      </header>

      <ProductFilterBar
        group="lensCare"
        basePath="/admin/products/lens-care"
        params={params}
        facets={facets}
      />

      <ProductTable
        products={result.items}
        group="lensCare"
        view={params.view}
        initialNew={isNew === "1"}
        emptyTitle={hasFilters ? "No lens care matches" : "No lens care yet"}
      />

      <div className="flex flex-col items-center gap-3">
        <p className="text-xs text-muted">
          Showing {range.from}–{range.to} of {result.total} products
        </p>
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          basePath="/admin/products/lens-care"
          params={record}
          defaults={ADMIN_DEFAULTS}
        />
      </div>
    </div>
  );
}
