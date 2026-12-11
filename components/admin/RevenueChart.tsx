"use client";

import { useMemo, useState } from "react";
import { formatCents } from "@/lib/format";
import type { ChartDay } from "@/lib/admin/queries";

type Bucket = { label: string; framesCents: number; lensCents: number };

function toWeekly(daily: ChartDay[]): Bucket[] {
  const buckets: Bucket[] = [];
  for (let i = 0; i < daily.length; i += 7) {
    const slice = daily.slice(i, i + 7);
    buckets.push({
      label: slice[0]?.date.slice(5) ?? "",
      framesCents: slice.reduce((s, d) => s + d.framesCents, 0),
      lensCents: slice.reduce((s, d) => s + d.lensCents, 0),
    });
  }
  return buckets;
}

export function RevenueChart({ data }: { data: ChartDay[] }) {
  const [mode, setMode] = useState<"daily" | "weekly">("daily");

  const buckets: Bucket[] = useMemo(
    () =>
      mode === "daily"
        ? data.map((d) => ({ label: d.date.slice(5), framesCents: d.framesCents, lensCents: d.lensCents }))
        : toWeekly(data),
    [data, mode],
  );

  const max = Math.max(1, ...buckets.map((b) => b.framesCents + b.lensCents));
  const W = 720;
  const H = 220;
  const padB = 22;
  const plotH = H - padB - 8;
  const slot = W / Math.max(1, buckets.length);
  const barW = Math.max(3, Math.min(14, slot * 0.32));

  const totals = buckets.reduce(
    (acc, b) => ({ frames: acc.frames + b.framesCents, lens: acc.lens + b.lensCents }),
    { frames: 0, lens: 0 },
  );

  return (
    <section aria-labelledby="revenue-chart-heading" className="rounded-card bg-surface p-5 ring-1 ring-ink/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Revenue · last 30 days</p>
          <h2 id="revenue-chart-heading" className="mt-1 font-display text-2xl text-ink">
            Frames vs lens care
          </h2>
        </div>
        <div
          role="group"
          aria-label="Chart range"
          className="inline-flex rounded-full border border-border bg-background p-1 text-[11px] font-semibold uppercase tracking-[0.12em]"
        >
          {(["daily", "weekly"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={[
                "rounded-full px-3.5 py-1.5 transition-colors",
                mode === m ? "bg-ink text-surface" : "text-muted hover:text-ink",
              ].join(" ")}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm bg-ink" />
          Frames · {formatCents(totals.frames)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm bg-accent" />
          Lens care · {formatCents(totals.lens)}
        </span>
      </p>

      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Revenue chart (${mode}): frames ${formatCents(totals.frames)}, lens care ${formatCents(totals.lens)} over the last 30 days.`}
          className="min-w-[560px] w-full"
        >
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <line
              key={f}
              x1="0"
              x2={W}
              y1={8 + plotH * (1 - f)}
              y2={8 + plotH * (1 - f)}
              stroke="var(--border)"
              strokeWidth="1"
            />
          ))}
          {buckets.map((b, i) => {
            const x = slot * i + slot / 2;
            const fh = (b.framesCents / max) * plotH;
            const lh = (b.lensCents / max) * plotH;
            const base = 8 + plotH;
            return (
              <g key={`${b.label}-${i}`}>
                <rect x={x - barW - 1} y={base - fh} width={barW} height={fh} rx="2" style={{ fill: "var(--ink)" }} />
                <rect x={x + 1} y={base - lh} width={barW} height={lh} rx="2" style={{ fill: "var(--accent)" }} />
                {i % Math.ceil(buckets.length / 8 || 1) === 0 || buckets.length <= 8 ? (
                  <text x={x} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--muted)" style={{ textTransform: "uppercase" }}>
                    {b.label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      <table className="sr-only">
        <caption>Daily revenue split, last 30 days</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Frames</th>
            <th scope="col">Lens care</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{d.date}</td>
              <td>{formatCents(d.framesCents)}</td>
              <td>{formatCents(d.lensCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
