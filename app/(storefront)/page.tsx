import Image from "next/image";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { ProductCard } from "@/components/ProductCard";
import {
  ArrowRightIcon,
  CheckIcon,
  ReturnsIcon,
  ShieldIcon,
  SparkleIcon,
  TruckIcon,
} from "@/components/icons";
import { BANNER_IMAGE } from "@/lib/assets";
import { getCatalog, getStoreSettings } from "@/lib/catalog";
import { isOnOffer, productKind } from "@/lib/products";

const VALUE_PROPS = [
  {
    icon: TruckIcon,
    title: "Complimentary shipping",
    copy: "On every order over $75",
  },
  {
    icon: ShieldIcon,
    title: "UV400 protection",
    copy: "Full-spectrum lens coating",
  },
  {
    icon: ReturnsIcon,
    title: "30-day returns",
    copy: "Try them at home, risk free",
  },
  {
    icon: SparkleIcon,
    title: "Hand-finished",
    copy: "Polished acetate, small batch",
  },
];

export default async function Home() {
  const [{ all, lensCare }, settings] = await Promise.all([
    getCatalog(),
    getStoreSettings(),
  ]);
  const frames = all.filter((p) => productKind(p) === "frames");
  const featured = frames.slice(0, 8);
  const offers = frames.filter(isOnOffer);

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <Hero />

      <section aria-label="Why Velora" className="border-y border-border bg-surface/60">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-x-6 gap-y-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {VALUE_PROPS.map(({ icon: Icon, title, copy }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background-alt text-ink">
                <Icon width={18} height={18} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                  {title}
                </p>
                <p className="mt-1 text-xs text-muted">{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {offers.length > 0 ? (
        <section
          aria-labelledby="offers-heading"
          className="border-b border-border bg-surface/60"
        >
          <div className="mx-auto max-w-7xl px-4 pb-6 pt-16 sm:px-6 lg:px-8 lg:pt-20">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Limited time</p>
                <h2
                  id="offers-heading"
                  className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl"
                >
                  {settings.offerTitle ?? "Special offers"}
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
                  {settings.offerText ??
                    "Hand-finished frames at a little less — save on this week’s selected silhouettes while they last."}
                </p>
              </div>
              <Link
                href="/products"
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-ink/15 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-surface sm:self-auto"
              >
                Shop all frames
                <ArrowRightIcon width={15} height={15} />
              </Link>
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {offers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section
        aria-labelledby="collection-heading"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">The collection</p>
            <h2
              id="collection-heading"
              className="mt-3 max-w-xl font-display text-4xl leading-tight text-ink sm:text-5xl"
            >
              Frames for the long light
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
              Sculpted silhouettes in warm tortoise, matte black and honey
              acetate — each pair finished with UV400 lenses.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-ink/15 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-surface sm:self-auto"
          >
            View all {frames.length}
            <ArrowRightIcon width={15} height={15} />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              badge={index < 2 ? "New" : undefined}
            />
          ))}
        </div>
      </section>

      {lensCare.length > 0 ? (
        <section
          aria-labelledby="lens-care-heading"
          className="border-y border-border bg-surface/60"
        >
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Lens care</p>
                <h2
                  id="lens-care-heading"
                  className="mt-3 max-w-xl font-display text-4xl leading-tight text-ink sm:text-5xl"
                >
                  Lenses, and the care they need
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
                  Daily and monthly contact lenses alongside multipurpose
                  solutions, saline and rewetting drops — with the expiry date
                  on every listing.
                </p>
              </div>
              <Link
                href="/products"
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-ink/15 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-surface sm:self-auto"
              >
                Shop lens care
                <ArrowRightIcon width={15} height={15} />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {lensCare.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
        <div className="grid overflow-hidden rounded-[2.5rem] bg-hero text-hero-foreground christmas:bg-[#66101c] lg:grid-cols-2">
          <div className="relative min-h-[18rem] lg:min-h-[34rem]">
            <Image
              src={BANNER_IMAGE}
              alt="The Velora wordmark in warm sand tones"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-hero/60 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-hero/20"
            />
          </div>

          <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-hero-foreground/60">
              The house of Velora
            </p>
            <h2 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
              Considered frames, made to <em className="text-[#d9b98c] christmas:text-[#f0cf94]">last.</em>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-hero-foreground/70 sm:text-base">
              Every Velora frame begins as a block of acetate, then is cut,
              tumbled and polished by hand. The result is a lighter, stronger
              pair that settles into your face — not the other way around.
            </p>

            <ul className="mt-7 space-y-3">
              {[
                "Hand-polished bio-acetate frames",
                "Mirrored, gradient and smoke lenses",
                "Adjustable temples and a soft case included",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-hero-foreground/85">
                  <CheckIcon width={16} height={16} className="mt-0.5 shrink-0 text-[#d9b98c] christmas:text-[#f0cf94]" />
                  {item}
                </li>
              ))}
            </ul>

            <Link
              href="/about"
              className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-hero-foreground px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-hero transition-colors hover:bg-[#e9dcc8]"
            >
              Read our story
              <ArrowRightIcon width={15} height={15} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
