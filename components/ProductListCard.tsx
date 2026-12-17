import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductPlaceholderArt } from "@/components/ProductPlaceholderArt";
import { ShowMoreButton } from "@/components/ShowMoreButton";
import { WishlistButton } from "@/components/WishlistButton";
import { ArrowUpRightIcon } from "@/components/icons";
import { formatExpiry, formatPrice } from "@/lib/format";
import {
  defaultVariant,
  hasMultipleVariants,
  isOnOffer,
  type Product,
} from "@/lib/products";

/** Horizontal sibling of `ProductCard` for the shop list view. */
export function ProductListCard({
  product,
  badge,
  initialIsWishlisted = false,
}: {
  product: Product;
  badge?: string;
  initialIsWishlisted?: boolean;
}) {
  const onOffer = isOnOffer(product);
  const cardBadge = badge ?? (onOffer ? "Sale" : undefined);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[1.5rem] bg-surface ring-1 ring-ink/5 transition-all duration-300 hover:shadow-xl hover:shadow-ink/5 christmas:hover:shadow-[0_18px_40px_rgba(179,18,42,0.14)] sm:flex-row">
      <div className="relative shrink-0 sm:w-56">
        <Link
          href={`/products/${product.id}`}
          aria-label={`View ${product.name}`}
          className="relative block aspect-square w-full overflow-hidden bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
        >
          {cardBadge ? (
            <span
              className={[
                "absolute left-4 top-4 z-10 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
                onOffer && !badge
                  ? "bg-accent text-surface christmas:bg-ink christmas:text-surface"
                  : "bg-ink text-surface christmas:bg-ink christmas:text-surface",
              ].join(" ")}
            >
              {cardBadge}
            </span>
          ) : null}

          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, 224px"
              className="object-contain p-6 drop-shadow-[0_20px_24px_rgba(27,25,23,0.1)] transition-transform duration-700 ease-out group-hover:scale-[1.06]"
            />
          ) : (
            <span className="flex h-full items-center justify-center">
              <ProductPlaceholderArt
                product={product}
                className="h-3/5 w-4/5 transition-transform duration-700 ease-out group-hover:scale-[1.06]"
              />
            </span>
          )}

          <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center bg-gradient-to-t from-ink/45 to-transparent px-4 pb-4 pt-12 text-[11px] font-semibold uppercase tracking-[0.18em] text-surface opacity-0 transition-opacity duration-300 group-hover:opacity-100 christmas:from-[#f9ede3]/60 christmas:text-[#f9ede3]">
            View details
            <ArrowUpRightIcon width={13} height={13} className="ml-1" />
          </span>
        </Link>

        <WishlistButton
          itemId={product.id}
          productName={product.name}
          initialIsWishlisted={initialIsWishlisted}
          className="absolute right-3 top-3 z-20"
        />
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-base font-semibold leading-snug tracking-wide text-ink">
              <Link
                href={`/products/${product.id}`}
                className="transition-colors hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                {product.name}
              </Link>
            </h3>
            <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
              {product.meta ?? product.barcode ?? "Velora"}
            </p>
            {product.barcode && product.meta ? (
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-muted">
                {product.barcode}
              </p>
            ) : null}
            {product.expiresAt ? (
              <p
                className={[
                  "mt-1 text-[11px]",
                  product.expiringSoon ? "font-medium text-accent" : "text-muted",
                ].join(" ")}
              >
                {product.expiringSoon ? "Expires soon · " : "Expires "}
                {formatExpiry(product.expiresAt)}
              </p>
            ) : null}
          </div>
          <div className="shrink-0 text-right">
            <p
              className={[
                "text-base font-semibold",
                onOffer ? "text-accent" : "text-ink",
              ].join(" ")}
            >
              {formatPrice(product.price)}
            </p>
            {onOffer ? (
              <p className="text-[11px] text-muted line-through">
                {formatPrice(product.compareAtPrice!)}
              </p>
            ) : null}
          </div>
        </div>

        {product.description ? (
          <p className="mt-3 line-clamp-2 max-w-2xl text-sm leading-relaxed text-muted">
            {product.description}
          </p>
        ) : null}

        <div className="mt-auto flex flex-col gap-2 pt-5 sm:flex-row sm:justify-end">
          <div className="sm:w-44">
            {hasMultipleVariants(product) ? (
              <Link
                href={`/products/${product.id}`}
                className="inline-flex w-full items-center justify-center rounded-full bg-ink px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-surface transition-all duration-200 hover:bg-ink-strong"
              >
                Select options
              </Link>
            ) : (
              <AddToCartButton
                product={product}
                variant={defaultVariant(product)}
                compact
                label="Add"
              />
            )}
          </div>
          <div className="sm:w-44">
            <ShowMoreButton product={product} compact />
          </div>
        </div>
      </div>
    </article>
  );
}
