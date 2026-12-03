import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex flex-1 items-center justify-center px-4 py-24 sm:px-6"
    >
      <div className="mx-auto max-w-lg text-center">
        <p className="font-display text-8xl leading-none text-ink/15 sm:text-9xl">404</p>
        <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">
          This frame is out of view.
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          The page you were looking for has moved or never existed. Let&apos;s get
          you back to the collection.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
          >
            Shop all frames
            <ArrowRightIcon width={15} height={15} />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-full border border-ink/15 px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
