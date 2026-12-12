import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductPurchase } from "@/components/ProductPurchase";
import { ArrowLeftIcon, PlusIcon } from "@/components/icons";
import { getCatalog, getProduct, getRelatedProducts } from "@/lib/catalog";
import { formatExpiry, formatPrice } from "@/lib/format";
import { isOnOffer, offerSaving, productKind } from "@/lib/products";

type ProductPageProps = { params: Promise<{ id: string }> };

// Only a small sample is prerendered at build time to validate the route.
// With ~3k products, generating every detail page at build time is too slow
// (the Vercel build wedged near the end of 3,084 static pages); remaining
// ids render on first request and are saved to disk. This blocking route
// opts out of instant-navigation validation while `params` resolve.
export const instant = false;

export async function generateStaticParams() {
  const { all } = await getCatalog();
  return all.slice(0, 3).map((product) => ({ id: product.id }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      images: product.image ? [{ url: product.image }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) notFound();

  const kind = productKind(product);
  const isFrame = kind === "frames";
  const frameNumber = isFrame
    ? product.id.replace(/\D/g, "").padStart(2, "0")
    : "";
  const related = await getRelatedProducts(product.id, 4);

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
          <Link href="/" className="transition-colors hover:text-ink">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/products" className="transition-colors hover:text-ink">
            Shop
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="truncate text-ink">
            {product.name}
          </span>
        </nav>
      </div>

      <section className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pb-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <ProductGallery product={product} />
          </div>

          <div className="self-start lg:sticky lg:top-28">
            <div className="flex items-center gap-3">
              <p className="eyebrow">
                {isFrame
                  ? `Frame No. ${frameNumber}`
                  : kind === "lenses"
                    ? "Contact lenses"
                    : "Lens solution"}
              </p>
              <span className="h-px flex-1 bg-border" />
              <span className="rounded-full bg-accent-soft px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                {isFrame
                  ? "New season"
                  : product.expiringSoon
                    ? "Expires soon"
                    : "Lens care"}
              </span>
            </div>

            <h1 className="mt-4 font-display text-4xl leading-[0.98] text-ink sm:text-5xl lg:text-6xl">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p
                className={[
                  "text-2xl font-semibold",
                  isOnOffer(product) ? "text-accent" : "text-ink",
                ].join(" ")}
              >
                {formatPrice(product.price)}
              </p>
              {isOnOffer(product) ? (
                <p className="text-base text-muted line-through">
                  {formatPrice(product.compareAtPrice!)}
                </p>
              ) : null}
              <p className="text-xs text-muted">Tax included</p>
              {isOnOffer(product) ? (
                <span className="rounded-full bg-accent-soft px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                  Save {formatPrice(offerSaving(product))}
                </span>
              ) : null}
            </div>

            <p className="mt-5 max-w-prose text-sm leading-relaxed text-muted sm:text-base">
              {product.description}
            </p>

            {product.expiresAt ? (
              <p
                className={[
                  "mt-4 text-xs",
                  product.expiringSoon
                    ? "font-medium text-accent"
                    : "text-muted",
                ].join(" ")}
              >
                Expires {formatExpiry(product.expiresAt)}
                {product.expiringSoon ? " · order soon" : ""}
              </p>
            ) : null}

            <ProductPurchase product={product} />

            <div className="mt-8 border-t border-border">
              <details className="group border-b border-border py-4" open>
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {isFrame ? "Frame details" : "Product details"}
                  <PlusIcon
                    width={16}
                    height={16}
                    className="text-muted transition-transform duration-200 group-open:rotate-45"
                  />
                </summary>
                <ul className="mt-4 grid gap-2 text-sm text-muted">
                  {(product.specs && product.specs.length > 0
                    ? product.specs
                    : isFrame
                      ? [
                          "Hand-polished bio-acetate frame",
                          "UV400 gradient lenses with anti-reflective coating",
                          "Integrated nose pads for an easy fit",
                          "Includes soft case, cloth and lifetime adjustments",
                        ]
                      : []
                  ).map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                  {product.barcode ? <li>Barcode {product.barcode}</li> : null}
                </ul>
              </details>

              <details className="group border-b border-border py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  Shipping &amp; returns
                  <PlusIcon
                    width={16}
                    height={16}
                    className="text-muted transition-transform duration-200 group-open:rotate-45"
                  />
                </summary>
                <ul className="mt-4 grid gap-2 text-sm text-muted">
                  <li>Complimentary shipping on orders over $75</li>
                  <li>Dispatched within 1–2 business days</li>
                  <li>
                    {isFrame
                      ? "30-day returns on unworn frames"
                      : "For hygiene reasons, opened lens care cannot be returned"}
                  </li>
                </ul>
              </details>
            </div>

            {isFrame ? (
              <div className="mt-6 flex items-center gap-2 text-[11px] text-muted">
                {product.image ? (
                  <Image
                    src={product.image}
                    alt=""
                    width={40}
                    height={40}
                    className="h-8 w-8 rounded-full bg-surface object-contain p-1 ring-1 ring-ink/5"
                  />
                ) : null}
                <span>
                  Complimentary case and cleaning cloth included with every frame.
                </span>
              </div>
            ) : (
              <p className="mt-6 text-[11px] text-muted">
                Store in a cool, dry place, away from direct sunlight.
              </p>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 ? (
        <section
          aria-labelledby="related-heading"
          className="border-t border-border bg-surface/50"
        >
          <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Keep looking</p>
                <h2
                  id="related-heading"
                  className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl"
                >
                  You may also like
                </h2>
              </div>
              <Link
                href="/products"
                className="inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:text-accent"
              >
                <ArrowLeftIcon width={14} height={14} />
                Back to all products
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
