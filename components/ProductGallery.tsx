"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";

export function ProductGallery({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  const [selected, setSelected] = useState(0);
  const safeImages = images.length > 0 ? images : [];
  const active = safeImages[selected];

  if (safeImages.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-[2rem] bg-surface text-sm text-muted">
        Image coming soon
      </div>
    );
  }

  const go = (direction: number) => {
    setSelected((index) => (index + direction + safeImages.length) % safeImages.length);
  };

  return (
    <div>
      <div className="group relative aspect-square overflow-hidden rounded-[2rem] bg-surface ring-1 ring-ink/5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 bottom-12 h-24 rounded-[50%] bg-ink/10 blur-2xl"
        />
        <Image
          key={active}
          src={active}
          alt={`${name} — view ${selected + 1}`}
          fill
          loading={selected === 0 ? "eager" : "lazy"}
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="animate-fade-in object-contain p-8 sm:p-12"
        />

        {safeImages.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/90 text-ink opacity-0 backdrop-blur transition-all duration-200 hover:bg-ink hover:text-surface focus-visible:opacity-100 group-hover:opacity-100"
            >
              <ArrowLeftIcon width={17} height={17} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/90 text-ink opacity-0 backdrop-blur transition-all duration-200 hover:bg-ink hover:text-surface focus-visible:opacity-100 group-hover:opacity-100"
            >
              <ArrowRightIcon width={17} height={17} />
            </button>
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-ink/70 px-3 py-1 text-[10px] font-medium tracking-[0.14em] text-surface backdrop-blur">
              {selected + 1} / {safeImages.length}
            </span>
          </>
        ) : null}
      </div>

      {safeImages.length > 1 ? (
        <ul className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-5">
          {safeImages.map((image, index) => {
            const isActive = index === selected;
            return (
              <li key={image} className="w-20 shrink-0 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSelected(index)}
                  aria-label={`Show photo ${index + 1} of ${safeImages.length}`}
                  aria-pressed={isActive}
                  className={[
                    "relative block aspect-square w-full overflow-hidden rounded-xl bg-surface ring-1 transition-all duration-200",
                    isActive
                      ? "ring-2 ring-ink"
                      : "ring-ink/5 hover:ring-ink/25",
                  ].join(" ")}
                >
                  <Image
                    src={image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 80px, 120px"
                    className="object-contain p-1.5"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
