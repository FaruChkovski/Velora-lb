import type { Metadata } from "next";
import { ProductsExplorer } from "@/components/ProductsExplorer";
import { REAL_PRODUCTS } from "@/lib/realProducts";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse all 62 Velora acetate frames — UV400 lenses, hand-finished frames and complimentary shipping over $75.",
};

export default function ProductsPage() {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="border-b border-border bg-surface/50">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pb-12 lg:pt-16">
          <p className="eyebrow">The collection · SS26</p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="max-w-2xl font-display text-5xl leading-[0.95] text-ink sm:text-6xl">
              All frames
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {REAL_PRODUCTS.length} considered silhouettes in polished acetate.
              Every pair ships with a soft case and cloth.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <ProductsExplorer products={REAL_PRODUCTS} />
      </div>
    </main>
  );
}
