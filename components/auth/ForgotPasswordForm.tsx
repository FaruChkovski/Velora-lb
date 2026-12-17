"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ArrowLeftIcon, MailIcon } from "@/components/icons";
import { requestPasswordReset } from "@/lib/password-actions";
import { toast } from "@/lib/toast";
import {
  fieldErrorsFrom,
  firstIssueMessage,
  forgotPasswordSchema,
} from "@/lib/validation/auth";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const emailId = useId();

  const busyLabel = busy ? "Sending…" : "Send reset link";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEmailError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      const message = firstIssueMessage(parsed.error, "Enter a valid email address.");
      setEmailError(fieldErrorsFrom(parsed.error).email ?? message);
      toast.error(message);
      return;
    }

    setBusy(true);
    try {
      const result = await requestPasswordReset(parsed.data.email);
      if (!result.ok) {
        setEmailError(result.error);
        toast.error(result.error);
        return;
      }
      setSentMessage(result.message);
      toast.success("Reset link sent. Check your inbox.");
    } catch {
      const message = "We couldn't send the reset email right now. Please try again.";
      toast.error(message);
      setEmailError(message);
    } finally {
      setBusy(false);
    }
  }

  if (sentMessage) {
    return (
      <div className="mt-6">
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-border bg-background px-4 py-4"
        >
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink">
            <MailIcon width={18} height={18} />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Check your inbox</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{sentMessage}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong"
          >
            Back to sign in
          </Link>
          <button
            type="button"
            onClick={() => {
              setSentMessage(null);
              setEmailError(null);
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink/40"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
      <div>
        <label
          htmlFor={emailId}
          className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink"
        >
          Email
        </label>
        <input
          id={emailId}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(null);
          }}
          placeholder="you@example.com"
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? `${emailId}-error` : undefined}
          className={[
            inputClass,
            emailError ? "border-accent/60 focus:border-accent" : "",
          ].join(" ")}
        />
        {emailError ? (
          <p id={`${emailId}-error`} role="alert" className="mt-2 text-xs font-medium text-accent">
            {emailError}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-surface/40 border-t-surface"
          />
        ) : null}
        {busyLabel}
      </button>

      <Link
        href="/login"
        className="flex items-center justify-center gap-2 pt-1 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeftIcon width={14} height={14} />
        Back to sign in
      </Link>
    </form>
  );
}
