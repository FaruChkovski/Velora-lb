import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { ProductCard } from "@/components/ProductCard";
import { ArrowRightIcon, HeartIcon } from "@/components/icons";
import { getUserWishlist } from "@/lib/wishlist-actions";

export const instant = false;

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Your saved Velora frames, contact lenses and lens care.",
  robots: { index: false, follow: false },
};

export default async function WishlistPage() {
  await connection();

  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=%2Fwishlist");
  }

  const result = await getUserWishlist();
  if (!result.ok) {
    if (result.code === "UNAUTHENTICATED") {
      redirect("/login?callbackUrl=%2Fwishlist");
    }
    return (
      <main id="main-content" tabIndex={-1} className="flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div
            role="alert"
            className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border-strong bg-surface/60 px-6 py-16 text-center"
          >
            <p className="font-display text-2xl text-ink">
              We couldn&apos;t load your wishlist
            </p>
            <p className="max-w-md text-sm text-muted">{result.error}</p>
            <a
              href="/wishlist"
              className="inline-flex items-center rounded-full bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-surface transition-colors hover:bg-ink-strong"
            >
              Try again
            </a>
          </div>
        </div>
      </main>
    );
  }

  const items = result.items;

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="border-b border-border bg-surface/50">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pb-12 lg:pt-16">
          <p className="eyebrow">Saved for later</p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="font-display text-5xl leading-[0.95] text-ink sm:text-6xl">
              Your wishlist
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {items.length > 0
                ? `${items.length} saved ${items.length === 1 ? "item" : "items"} — ready when you are.`
                : "Keep the frames and lens care you love in one place."}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <ProductCard
                key={item.productId}
                product={item.product}
                initialIsWishlisted
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border-strong bg-surface/60 px-6 py-16 text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-background-alt text-accent">
              <HeartIcon width={24} height={24} />
            </span>
            <div>
              <p className="font-display text-2xl text-ink">
                Your wishlist is empty
              </p>
              <p className="mt-1 max-w-md text-sm text-muted">
                Tap the heart on any product to save it here for later.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-surface transition-colors hover:bg-ink-strong christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
            >
              Explore the shop
              <ArrowRightIcon width={14} height={14} />
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
