"use client";

import { useCallback, useRef, useState } from "react";
import type { ConfirmationResult } from "firebase/auth";
import { useAuth } from "@/components/AuthProvider";
import {
  ArrowRightIcon,
  CloseIcon,
  GoogleIcon,
  UserIcon,
} from "@/components/icons";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";

type Mode = "signin" | "signup";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface";

function mapAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect.";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/invalid-verification-code":
      return "That code is not valid. Try again.";
    case "auth/code-expired":
      return "That code expired. Request a new one.";
    case "auth/popup-closed-by-user":
      return "Sign-in was cancelled.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Auth.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export function SignInButton() {
  const { user, initializing, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useScrollLock(open);
  useFocusTrap(panelRef, open, close);

  if (!initializing && user) {
    return (
      <button
        type="button"
        onClick={() => void signOut()}
        aria-label={`Sign out ${user.displayName ?? user.email ?? ""}`}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/5 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground"
      >
        <UserIcon width={18} height={18} />
        <span className="hidden sm:inline">Sign out</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Sign in or create account"
        className="inline-flex h-11 items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/5 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground"
      >
        <UserIcon width={18} height={18} />
        <span className="hidden sm:inline">Sign in</span>
      </button>

      <div
        aria-hidden="true"
        onClick={close}
        className={[
          "fixed inset-0 z-[80] bg-ink/40 backdrop-blur-[3px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Sign in to Velora"
        aria-hidden={!open}
        inert={!open}
        className={[
          "fixed inset-0 z-[85] flex items-center justify-center p-4 transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      >
        <div className="relative w-full max-w-md rounded-[1.75rem] border border-border bg-surface p-6 shadow-2xl sm:p-8">
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-ink transition-colors hover:bg-ink hover:text-surface"
          >
            <CloseIcon width={18} height={18} />
          </button>
          <AuthPanel />
        </div>
      </div>
    </>
  );
}

function AuthPanel() {
  const {
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPhoneCode,
    confirmPhoneCode,
  } = useAuth();

  const [mode, setMode] = useState<Mode>("signin");
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function resetFeedback() {
    setError(null);
    setInfo(null);
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    setBusy(true);
    try {
      if (mode === "signup") {
        await signUpWithEmail(name, email, password);
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    resetFeedback();
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    setBusy(true);
    try {
      const result = await sendPhoneCode(phone);
      setConfirmation(result);
      setInfo(`Code sent to ${phone}.`);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmCode(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmation) return;
    resetFeedback();
    setBusy(true);
    try {
      await confirmPhoneCode(confirmation, code);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="eyebrow">Welcome</p>
      <h2 className="mt-2 font-display text-3xl text-ink">
        {mode === "signup" ? "Create your account" : "Sign in"}
      </h2>
      <p className="mt-2 text-sm text-muted">
        Sign in to track orders and save your favourite frames.
      </p>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={busy}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-surface disabled:opacity-60"
      >
        <GoogleIcon width={18} height={18} />
        Continue with Google
      </button>

      <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-muted">
        <span className="h-px flex-1 bg-border" />
        or use
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="mb-4 inline-flex w-full rounded-full border border-border bg-background p-1 text-xs font-semibold uppercase tracking-[0.12em]">
        {(["email", "phone"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setMethod(value);
              resetFeedback();
            }}
            className={[
              "flex-1 rounded-full px-4 py-2 transition-colors",
              method === value ? "bg-ink text-surface" : "text-muted hover:text-ink",
            ].join(" ")}
          >
            {value === "email" ? "Email" : "Phone"}
          </button>
        ))}
      </div>

      {method === "email" ? (
        <form onSubmit={handleEmail} className="space-y-3">
          {mode === "signup" ? (
            <div>
              <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                Name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className={inputClass}
              />
            </div>
          ) : null}
          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong disabled:opacity-60"
          >
            {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
            <ArrowRightIcon width={15} height={15} />
          </button>
        </form>
      ) : confirmation ? (
        <form onSubmit={handleConfirmCode} className="space-y-3">
          <div>
            <label htmlFor="auth-code" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Verification code
            </label>
            <input
              id="auth-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong disabled:opacity-60"
          >
            {busy ? "Verifying…" : "Verify & sign in"}
            <ArrowRightIcon width={15} height={15} />
          </button>
        </form>
      ) : (
        <form onSubmit={handleSendCode} className="space-y-3">
          <div>
            <label htmlFor="auth-phone" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Phone number
            </label>
            <input
              id="auth-phone"
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+961 3 263 495"
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong disabled:opacity-60"
          >
            {busy ? "Sending…" : "Send code"}
            <ArrowRightIcon width={15} height={15} />
          </button>
        </form>
      )}

      <div id="velora-recaptcha-container" />

      {error ? (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      ) : null}
      {info ? (
        <p className="mt-4 rounded-xl bg-background-alt px-4 py-3 text-sm text-ink">
          {info}
        </p>
      ) : null}

      <p className="mt-5 text-center text-sm text-muted">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                resetFeedback();
              }}
              className="font-semibold text-ink underline decoration-border-strong decoration-2 underline-offset-4 hover:text-accent"
            >
              Sign in
            </button>
          </>
        ) : (
          <>
            New here?{" "}
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                resetFeedback();
              }}
              className="font-semibold text-ink underline decoration-border-strong decoration-2 underline-offset-4 hover:text-accent"
            >
              Create an account
            </button>
          </>
        )}
      </p>
    </div>
  );
}