import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { ArrowRightIcon } from "@/components/icons";
import { getCatalog } from "@/lib/catalog";
import { productKind } from "@/lib/products";

export const metadata: Metadata = {
  title: "New Arrivals",
  description:
    "The latest Velora frames — fresh acetate silhouettes and seasonal lens tints, just added to the collection.",
};

export default async function NewArrivalsPage() {
  const { all } = await getCatalog();
  const frames = all.filter((p) => productKind(p) === "frames");
  const arrivals = frames.slice(-8).reverse();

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
              The latest cuts from the studio — eight new silhouettes in warm
              acetate, smoke and honey lenses.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {arrivals.map((product) => (
            <ProductCard key={product.id} product={product} badge="New" />
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
          >
            Explore all {frames.length} frames
            <ArrowRightIcon width={15} height={15} />
          </Link>
        </div>
      </div>
    </main>
  );
}
