"use client";

import { useState } from "react";
import { ArrowRightIcon } from "@/components/icons";

const CONTACT_EMAIL = "hello@velora-lb.com";

export function ContactForm() {
  const [sent, setSent] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    const subject = encodeURIComponent(`Velora enquiry — ${name || "Hello"}`);
    const body = encodeURIComponent(
      `${message}\n\n— ${name}\nReply to: ${email}`,
    );
    setSent(true);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[1.75rem] border border-border bg-surface p-6 sm:p-8">
      <h2 className="font-display text-3xl text-ink">Send a note</h2>
      <p className="mt-2 text-sm text-muted">
        Tell us what you&apos;re looking for. We answer every message within one
        business day.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
            Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            placeholder="Your name"
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
            Email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface"
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          placeholder="I'd love help choosing a frame…"
          className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface"
        />
      </div>

      <button
        type="submit"
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
      >
        Send message
        <ArrowRightIcon width={15} height={15} />
      </button>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        {sent
          ? "Opening your email app… If nothing happens, write to hello@velora-lb.com."
          : "This opens your email app with the message ready to send. Nothing is stored on this site."}
      </p>
    </form>
  );
}
