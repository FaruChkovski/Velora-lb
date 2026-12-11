import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, SparkleIcon, SunIcon, TruckIcon } from "@/components/icons";
import { BANNER_IMAGE } from "@/lib/assets";
import { getCatalog } from "@/lib/catalog";
import { productKind } from "@/lib/products";

export const metadata: Metadata = {
  title: "About",
  description:
    "Velora is a small-batch eyewear house in Tripoli. Hand-polished acetate frames, UV400 lenses and a slower approach to style.",
};

const VALUES = [
  {
    icon: SparkleIcon,
    title: "Made by hand",
    copy: "Each frame is cut, tumbled and polished in small batches. No shortcuts, no mass production.",
  },
  {
    icon: SunIcon,
    title: "Built for the sun",
    copy: "Every lens is UV400 rated, with anti-reflective coating and a tint chosen for real daylight.",
  },
  {
    icon: TruckIcon,
    title: "Yours to try",
    copy: "Complimentary shipping over $75 and 30 days to decide. Frames should feel right at home.",
  },
];

export default async function AboutPage() {
  const { all } = await getCatalog();
  const frameCount = all.filter((p) => productKind(p) === "frames").length;
  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-12 sm:px-6 lg:px-8 lg:pb-16 lg:pt-16">
        <p className="eyebrow">Our story</p>
        <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[0.94] text-ink sm:text-6xl lg:text-7xl">
          A slower kind of <em className="text-accent">eyewear.</em>
        </h1>
        <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
          Velora began with a simple idea: a pair of sunglasses should feel as
          considered as the rest of what you wear. So we make fewer frames, more
          carefully — and finish every one by hand.
        </p>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:pb-24">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-background-alt ring-1 ring-ink/5">
          <Image
            src={BANNER_IMAGE}
            alt="The Velora wordmark framed in warm sand"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div>
          <p className="eyebrow">Since 2024 · Tripoli</p>
          <h2 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
            Frames with a point of view
          </h2>
          <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted sm:text-base">
            <p>
              We work with a small studio in Tripoli to develop shapes that sit
              somewhere between classic and current: a lifted corner here, a
              softer brow there. The kind of frame you reach for without
              thinking.
            </p>
            <p>
              The acetate is plant-based and hand-polished, the lenses are UV400
              rated, and the hardware is adjustable so the fit lasts longer than
              the season.
            </p>
          </div>

          <ul className="mt-6 space-y-3">
            {[
              "Small-batch production, never overstocked",
              "Plant-based acetate and UV400 lenses",
              "Repairs and adjustments for the life of the frame",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-ink">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <CheckIcon width={12} height={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y border-border bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-6 sm:grid-cols-3">
            {VALUES.map(({ icon: Icon, title, copy }) => (
              <div key={title} className="rounded-2xl border border-border bg-surface p-6">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-background-alt text-ink">
                  <Icon width={20} height={20} />
                </span>
                <h2 className="mt-4 text-sm font-semibold uppercase tracking-[0.12em] text-ink">
                  {title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{copy}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-center gap-4 rounded-[2rem] bg-hero px-6 py-10 text-center text-hero-foreground sm:px-10">
            <p className="font-display text-3xl sm:text-4xl">
              {frameCount} frames. One point of view.
            </p>
            <p className="max-w-md text-sm text-hero-foreground/70">
              Find the pair that feels like it was already yours.
            </p>
            <Link
              href="/products"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-hero-foreground px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-hero transition-colors hover:bg-[#e9dcc8]"
            >
              Shop the collection
              <ArrowRightIcon width={15} height={15} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
