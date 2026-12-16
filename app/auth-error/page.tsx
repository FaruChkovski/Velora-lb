import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sign-in didn't complete",
};

export default function AuthErrorPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex flex-1 items-center justify-center px-4 py-24 sm:px-6"
    >
      <div className="mx-auto max-w-lg text-center">
        <p className="eyebrow">Sign-in</p>
        <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">
          Sign-in didn&apos;t complete
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          Something interrupted sign-in — it may have been cancelled at the
          provider, or the session expired. No account was created or changed.
          Please try again from the home page.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
