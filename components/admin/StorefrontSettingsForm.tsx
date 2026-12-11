"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { saveStoreSettings } from "@/lib/admin/actions";
import type { ProductDto } from "@/lib/admin/queries";
import type { StoreSettingsData } from "@/lib/catalog";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/icons";
import { EmptyState } from "@/components/admin/EmptyState";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface";
const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink";

export function StorefrontSettingsForm({
  settings,
  frames,
}: {
  settings: StoreSettingsData;
  frames: ProductDto[];
}) {
  const router = useRouter();
  const [announcement, setAnnouncement] = useState(settings.announcementText);
  const [offerTitle, setOfferTitle] = useState(settings.offerTitle ?? "");
  const [offerText, setOfferText] = useState(settings.offerText ?? "");
  const [featuredIds, setFeaturedIds] = useState<string[]>(settings.heroFeaturedIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const byId = new Map(frames.map((f) => [f.id, f]));
  const featured = featuredIds
    .map((id) => byId.get(id))
    .filter((p): p is ProductDto => Boolean(p));

  function toggleFeatured(id: string) {
    setFeaturedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 8
          ? prev
          : [...prev, id],
    );
  }

  function move(id: string, dir: -1 | 1) {
    setFeaturedIds((prev) => {
      const next = [...prev];
      const i = next.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setBusy(true);
    const result = await saveStoreSettings({
      announcementText: announcement,
      offerTitle: offerTitle.trim() || null,
      offerText: offerText.trim() || null,
      heroFeaturedIds: featuredIds,
    });
    setBusy(false);
    if (result.ok) {
      setSaved(true);
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section aria-labelledby="announcement-heading" className="rounded-card bg-surface p-5 ring-1 ring-ink/5 sm:p-6">
        <h2 id="announcement-heading" className="font-display text-2xl text-ink">Announcement bar</h2>
        <p className="mt-1 text-sm text-muted">Shown at the very top of every storefront page.</p>

        <div aria-hidden="true" className="mt-4 rounded-full bg-ribbon px-4 py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-hero-foreground/85">
          {announcement || " "}
        </div>

        <div className="mt-4">
          <label htmlFor="set-announcement" className={labelClass}>Announcement text</label>
          <input
            id="set-announcement"
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            className={inputClass}
            placeholder="Complimentary shipping over $75 · 30-day returns"
          />
        </div>
      </section>

      <section aria-labelledby="offer-heading" className="rounded-card bg-surface p-5 ring-1 ring-ink/5 sm:p-6">
        <h2 id="offer-heading" className="font-display text-2xl text-ink">Special offers section</h2>
        <p className="mt-1 text-sm text-muted">Headline and copy for the homepage offers block. Leave blank for defaults.</p>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="set-offer-title" className={labelClass}>Offer title</label>
            <input id="set-offer-title" value={offerTitle} onChange={(e) => setOfferTitle(e.target.value)} className={inputClass} placeholder="Special offers" />
          </div>
          <div>
            <label htmlFor="set-offer-text" className={labelClass}>Offer text</label>
            <textarea id="set-offer-text" rows={2} value={offerText} onChange={(e) => setOfferText(e.target.value)} className={inputClass} placeholder="Hand-finished frames at a little less…" />
          </div>
        </div>
      </section>

      <section aria-labelledby="hero-heading" className="rounded-card bg-surface p-5 ring-1 ring-ink/5 sm:p-6">
        <h2 id="hero-heading" className="font-display text-2xl text-ink">Hero featured frames</h2>
        <p className="mt-1 text-sm text-muted">
          Pick up to 8 active frames for the homepage hero slider, in order. Use the arrows to reorder.
        </p>

        {featured.length > 0 ? (
          <ol className="mt-4 space-y-2">
            {featured.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-border bg-background px-3 py-2">
                <span className="w-5 text-center text-xs font-semibold text-muted">{i + 1}</span>
                {p.images[0] ? (
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface ring-1 ring-ink/5">
                    <Image src={p.images[0]} alt="" fill sizes="40px" className="object-contain p-1" />
                  </span>
                ) : null}
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{p.name}</span>
                <button type="button" aria-label={`Move ${p.name} up`} disabled={i === 0} onClick={() => move(p.id, -1)} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink disabled:opacity-40">
                  <ChevronUpIcon width={15} height={15} />
                </button>
                <button type="button" aria-label={`Move ${p.name} down`} disabled={i === featured.length - 1} onClick={() => move(p.id, 1)} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink disabled:opacity-40">
                  <ChevronDownIcon width={15} height={15} />
                </button>
                <button type="button" onClick={() => toggleFeatured(p.id)} className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                  Remove
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-4">
            <EmptyState title="No hero frames selected" copy="The first six frames will be featured until you pick some." />
          </div>
        )}

        <p className="eyebrow mt-6">All active frames</p>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {frames.map((p) => {
            const selected = featuredIds.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleFeatured(p.id)}
                  className={[
                    "flex w-full items-center gap-2 rounded-2xl border px-3 py-2 text-left text-sm transition-colors",
                    selected
                      ? "border-ink bg-ink text-surface"
                      : "border-border bg-background text-ink hover:border-ink/40",
                  ].join(" ")}
                >
                  {p.images[0] ? (
                    <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-surface ring-1 ring-ink/5">
                      <Image src={p.images[0]} alt="" fill sizes="36px" className="object-contain p-1" />
                    </span>
                  ) : null}
                  <span className="min-w-0 truncate">{p.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {error ? (
        <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">{error}</p>
      ) : null}
      {saved ? (
        <p role="status" className="rounded-xl bg-background-alt px-4 py-3 text-sm text-ink">
          Saved — the storefront reflects these changes now.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center justify-center rounded-full bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong disabled:opacity-50"
      >
        {busy ? "Saving…" : "Save storefront settings"}
      </button>
    </form>
  );
}
