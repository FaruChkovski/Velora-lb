import type { ReactNode } from "react";

/** Centered card shell shared by the sign-in, forgot-password and reset pages. */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="w-full max-w-md rounded-[1.75rem] border border-border bg-surface p-6 shadow-xl shadow-ink/5 sm:p-8">
          {children}
        </div>
      </section>
    </main>
  );
}
