import { connection } from "next/server";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ShopExplorer } from "@/components/shop/ShopExplorer";
import { ProductGridSkeleton, ProductListSkeleton } from "@/components/shop/ProductSkeleton";
import { parseShopParams, type RawSearchParams } from "@/lib/pagination";
import { queryProducts, getProductTotalAll } from "@/lib/shop/query";

export const instant = false;

export const metadata: Metadata = {
  title: "New Arrivals",
  description:
    "The latest Velora frames — fresh acetate silhouettes and seasonal lens tints, just added to the collection.",
};

async function ProductGrid({
  params,
  basePath,
}: {
  params: Awaited<ReturnType<typeof parseShopParams>>;
  basePath: string;
}) {
  await connection();
  const result = await queryProducts(params, { preset: "new-arrivals" });
  return (
    <ShopExplorer
      result={result}
      params={params}
      basePath={basePath}
      preset="new-arrivals"
    />
  );
}

export default async function NewArrivalsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = parseShopParams(await searchParams);
  const isListView = params.view === "list";
  const totalAll = await getProductTotalAll(params, { preset: "new-arrivals" });

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="border-b border-border bg-surface/50">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pb-12 lg:pt-16">
          <p className="eyebrow">Just landed · SS26</p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="max-w-2xl font-display text-5xl leading-[0.95] text-ink sm:text-6xl">
              New arrivals
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              The latest {totalAll}{" "}
              {totalAll === 1 ? "frame" : "frames"} from the studio —
              fresh silhouettes in warm acetate, smoke and honey lenses,
              newest first.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <Suspense
          fallback={
            isListView
              ? <ProductListSkeleton />
              : <ProductGridSkeleton />
          }
        >
          <ProductGrid params={params} basePath="/new-arrivals" />
        </Suspense>
      </div>
    </main>
  );
}