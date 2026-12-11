"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "@/components/icons";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/products";

const AUTOPLAY_MS = 5000;

export function HeroFeaturedSlider({ products }: { products: Product[] }) {
  const slides = products
    .filter((p): p is Product & { image: string } => Boolean(p.image))
    .slice(0, 6);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceRef.current = mq.matches;
    const onChange = () => {
      reduceRef.current = mq.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (paused || count <= 1) return;
    const id = setInterval(() => {
      if (reduceRef.current) return;
      setIndex((current) => (current + 1) % count);
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [paused, count]);

  const go = useCallback(
    (direction: number) => {
      setIndex((current) => (current + direction + count) % count);
    },
    [count],
  );

  if (count === 0) return null;
  const active = slides[index];

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured frames"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative mx-auto max-w-[30rem] lg:max-w-none">
        <div className="group relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-surface ring-1 ring-ink/5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 bottom-10 h-28 rounded-[50%] bg-ink/10 blur-2xl"
          />

          <div
            className="absolute inset-0 flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {slides.map((product, slideIndex) => {
              const isActive = slideIndex === index;
              return (
                <div
                  key={product.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${slideIndex + 1} of ${count}`}
                  aria-hidden={!isActive}
                  className="relative h-full w-full shrink-0"
                >
                  <Image
                    src={product.image}
                    alt={isActive ? `${product.name} acetate sunglasses` : ""}
                    fill
                    loading={slideIndex === 0 ? "eager" : "lazy"}
                    fetchPriority={slideIndex === 0 ? "high" : undefined}
                    sizes="(max-width: 1024px) 92vw, 46vw"
                    className="object-contain p-8 drop-shadow-[0_30px_35px_rgba(27,25,23,0.14)] sm:p-12"
                  />
                </div>
              );
            })}
          </div>

          <span className="absolute right-5 top-5 inline-flex flex-col items-center justify-center rounded-full bg-surface/85 px-4 py-3 text-center backdrop-blur">
            <span className="font-display text-lg leading-none text-ink">UV400</span>
            <span className="mt-0.5 text-[8px] uppercase tracking-[0.18em] text-muted">
              Protection
            </span>
          </span>

          <span className="absolute bottom-5 right-6 text-right font-display text-sm italic text-ink/60">
            SS26 edit
          </span>

          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous featured frame"
                className="absolute left-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/90 text-ink opacity-0 backdrop-blur transition-all duration-200 hover:bg-ink hover:text-surface focus-visible:opacity-100 group-hover:opacity-100"
              >
                <ArrowLeftIcon width={17} height={17} />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next featured frame"
                className="absolute right-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/90 text-ink opacity-0 backdrop-blur transition-all duration-200 hover:bg-ink hover:text-surface focus-visible:opacity-100 group-hover:opacity-100"
              >
                <ArrowRightIcon width={17} height={17} />
              </button>

              <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-2">
                {slides.map((product, dotIndex) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => setIndex(dotIndex)}
                    aria-label={`Show featured frame ${dotIndex + 1} of ${count}`}
                    aria-current={dotIndex === index}
                    className={[
                      "h-1.5 rounded-full transition-all duration-300",
                      dotIndex === index ? "w-6 bg-ink" : "w-1.5 bg-ink/30 hover:bg-ink/50",
                    ].join(" ")}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>

        <Link
          href={`/products/${active.id}`}
          className="absolute -bottom-5 left-4 flex items-center gap-4 rounded-2xl border border-border bg-surface/95 p-3 pr-4 shadow-xl shadow-ink/10 backdrop-blur transition-transform duration-300 hover:-translate-y-1 sm:left-6"
        >
          <span className="relative h-14 w-14 overflow-hidden rounded-xl bg-surface ring-1 ring-ink/5">
            <Image
              src={active.image}
              alt=""
              fill
              sizes="56px"
              className="object-contain p-1.5"
            />
          </span>
          <span>
            <span className="block text-[9px] uppercase tracking-[0.18em] text-muted">
              Featured frame
            </span>
            <span className="mt-0.5 block text-xs font-semibold text-ink">
              {active.name}
            </span>
            <span className="block text-xs text-muted">
              {formatPrice(active.price)}
            </span>
          </span>
          <ArrowUpRightIcon width={16} height={16} className="ml-2 text-ink" />
        </Link>
      </div>
    </div>
  );
}