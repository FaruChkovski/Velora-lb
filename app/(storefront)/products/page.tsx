import type { Metadata } from "next";
import { ProductsExplorer } from "@/components/ProductsExplorer";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse the Velora shop — hand-finished acetate sunglasses, contact lenses and lens care solutions.",
};

export default async function ProductsPage() {
  const { all } = await getCatalog();

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="border-b border-border bg-surface/50">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pb-12 lg:pt-16">
          <p className="eyebrow">The shop · SS26</p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="max-w-2xl font-display text-5xl leading-[0.95] text-ink sm:text-6xl">
              Shop all
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {all.length} products: hand-finished frames, contact
              lenses and the solutions that care for them.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <ProductsExplorer products={all} />
      </div>
    </main>
  );
}
