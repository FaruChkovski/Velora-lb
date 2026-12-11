import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  SparkleIcon,
  SunIcon,
} from "@/components/icons";
import { HeroFeaturedSlider } from "@/components/HeroFeaturedSlider";
import { SantaHat } from "@/components/SantaHat";
import { getCatalog, getStoreSettings } from "@/lib/catalog";
import { productKind, type Product } from "@/lib/products";

export async function Hero() {
  const [{ all }, settings] = await Promise.all([getCatalog(), getStoreSettings()]);
  const frames = all.filter((p) => productKind(p) === "frames");
  const byId = new Map<string, Product>(all.map((p) => [p.id, p]));
  const featured = settings.heroFeaturedIds
    .map((id) => byId.get(id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 8);
  const heroFeatured = featured.length > 0 ? featured : frames.slice(0, 6);
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-[#f4e9d7]/70 blur-3xl christmas:bg-[#d21e2b]/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#f6ecdc]/60 blur-3xl christmas:bg-[#d21e2b]/15"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:pb-24 lg:pt-16">
        <div className="animate-fade-up">
          <p className="inline-flex items-center gap-2 rounded-full border border-border-strong/60 bg-surface/60 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink christmas:border-[#b3122a]/40 christmas:bg-[#b3122a]/10 christmas:text-[#ff5a45]">
            <SparkleIcon width={13} height={13} className="text-accent" />
            New season · SS26
          </p>

          <h1
            id="hero-heading"
            className="mt-6 font-display text-[3.3rem] leading-[0.92] tracking-[-0.01em] text-ink sm:text-8xl lg:text-[6.2rem]"
          >
            Where style
            <br />
            meets the <em className="text-accent">sun.</em>
          </h1>

          <p className="mt-6 max-w-md text-base leading-relaxed text-muted sm:text-lg">
            Hand-finished acetate frames with mirrored and gradient lenses.
            Sixty-two considered silhouettes, made for long days and late light.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/products"
              className="relative inline-flex items-center gap-2 rounded-full bg-ink px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-all duration-200 hover:bg-ink-strong hover:shadow-lg hover:shadow-ink/10 active:scale-[0.98] christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e] christmas:hover:shadow-[0_12px_30px_rgba(179,18,42,0.28)]"
            >
              <SantaHat className="-right-2 -top-4 h-8 w-8 rotate-12" />
              Shop the collection
              <ArrowRightIcon width={16} height={16} />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:text-accent"
            >
              Our story
              <ArrowUpRightIcon width={15} height={15} />
            </Link>
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-border pt-6">
            <div>
              <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">Frames</dt>
              <dd className="mt-1 font-display text-3xl text-ink">
                {frames.length}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">Lenses</dt>
              <dd className="mt-1 inline-flex items-center gap-1.5 font-display text-3xl text-ink">
                UV400
                <SunIcon width={17} height={17} className="text-accent" />
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">Returns</dt>
              <dd className="mt-1 font-display text-3xl text-ink">30 days</dd>
            </div>
          </dl>
        </div>

        <div className="animate-fade-up [animation-delay:120ms]">
          <HeroFeaturedSlider products={heroFeatured} />
        </div>
      </div>
    </section>
  );
}
