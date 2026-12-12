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

export const metadata: Metadata = { title: "Catalog — Frames" };

type Props = { searchParams: Promise<RawSearchParams & { new?: string }> };

export default async function AdminFramesPage({ searchParams }: Props) {
  await connection();
  const raw = await searchParams;
  const { new: isNew, ...rest } = raw;
  const params = parseAdminProductParams(rest);
  const [result, facets] = await Promise.all([
    getProductsPage("frames", params),
    getProductFacets("frames", params),
  ]);
  const record = adminParamsToRecord(params);
  const range = showingRange(result.page, result.perPage, result.total);
  const hasFilters =
    params.q !== "" ||
    params.status !== "all" ||
    params.stock !== "all" ||
    params.onSale ||
    params.material.length > 0;

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Catalog</p>
        <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">Frames</h1>
        <p className="mt-2 text-sm text-muted">
          {result.total} frames{params.q ? <> matching “<span className="font-medium text-ink">{params.q}</span>”</> : null}.
          Inactive frames disappear from the storefront immediately.
        </p>
      </header>

      <ProductFilterBar
        group="frames"
        basePath="/admin/products/frames"
        params={params}
        facets={facets}
      />

      <ProductTable
        products={result.items}
        group="frames"
        view={params.view}
        initialNew={isNew === "1"}
        emptyTitle={hasFilters ? "No frames match" : "No frames yet"}
      />

      <div className="flex flex-col items-center gap-3">
        <p className="text-xs text-muted">
          Showing {range.from}–{range.to} of {result.total} frames
        </p>
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          basePath="/admin/products/frames"
          params={record}
          defaults={ADMIN_DEFAULTS}
        />
      </div>
    </div>
  );
}
