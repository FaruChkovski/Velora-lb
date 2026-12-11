"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "@/components/icons";

type Result = { id: string; label: string; href: string };
type Results = { products: Result[]; orders: Result[]; customers: Result[] };

async function fetchResults(q: string): Promise<Results | null> {
  try {
    const res = await fetch(`/admin/search?q=${encodeURIComponent(q)}`);
    if (!res.ok) return null;
    return (await res.json()) as Results;
  } catch {
    return null;
  }
}

export function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!q.trim()) return;
    const t = setTimeout(async () => {
      const r = await fetchResults(q.trim());
      setResults(r);
      setOpen(true);
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const firstHref =
    results?.products[0]?.href ?? results?.orders[0]?.href ?? results?.customers[0]?.href;

  const groups: Array<[string, Result[]]> = results
    ? [
        ["Products", results.products],
        ["Orders", results.orders],
        ["Customers", results.customers],
      ]
    : [];

  return (
    <div ref={wrapRef} className="relative min-w-0 flex-1 sm:max-w-sm">
      <SearchIcon
        width={16}
        height={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => results && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && firstHref) {
            e.preventDefault();
            setOpen(false);
            router.push(firstHref);
          }
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Search products, orders, customers…"
        aria-label="Global search"
        className="w-full rounded-full border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface"
      />
      {open && q.trim() && results ? (
        <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-border bg-surface p-2 shadow-xl">
          {groups.every(([, items]) => items.length === 0) ? (
            <p className="px-3 py-3 text-sm text-muted">No results for “{q.trim()}”.</p>
          ) : (
            groups.map(([label, items]) =>
              items.length > 0 ? (
                <div key={label} className="py-1">
                  <p className="eyebrow px-3 pb-1 pt-2">{label}</p>
                  {items.map((r) => (
                    <a
                      key={`${label}-${r.id}`}
                      href={r.href}
                      onClick={() => setOpen(false)}
                      className="block truncate rounded-xl px-3 py-2 text-sm text-ink transition-colors hover:bg-background-alt"
                    >
                      {r.label}
                    </a>
                  ))}
                </div>
              ) : null,
            )
          )}
        </div>
      ) : null}
    </div>
  );
}
