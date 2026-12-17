"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { signIn } from "next-auth/react";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { registerWithCredentials } from "@/lib/auth-actions";
import {
  clearFirebaseClientSession,
  firebaseConfigured,
  getFirebaseAuth,
} from "@/lib/firebase";
import {
  ArrowRightIcon,
  CheckIcon,
  GoogleIcon,
} from "@/components/icons";

type Mode = "signin" | "signup";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface";

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was cancelled.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google pop-up. Allow pop-ups and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Google sign-in.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not enabled for this Firebase project.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    default:
      return "Google sign-in could not be completed. Please try again.";
  }
}

export type AuthPanelProps = {
  initialMode?: Mode;
  /** Destination passed to Firebase sign-in (credentials uses `onSuccess`). */
  callbackUrl?: string;
  /** Shown above the form, e.g. after a successful password reset. */
  notice?: string | null;
  onSuccess?: () => void;
  /** Called before navigating away (e.g. close the sign-in dialog). */
  onNavigate?: () => void;
  headingLevel?: "h1" | "h2";
};

export function AuthPanel({
  initialMode = "signin",
  callbackUrl = "/",
  notice = null,
  onSuccess,
  onNavigate,
  headingLevel = "h1",
}: AuthPanelProps) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const googleEnabled = firebaseConfigured;
  const fieldId = useId();

  function resetFeedback() {
    setError(null);
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    setBusy(true);
    try {
      if (mode === "signup") {
        const result = await registerWithCredentials(name, email, password);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        const res = await signIn("credentials", {
          email: email.trim().toLowerCase(),
          password,
          redirect: false,
        });
        if (res?.error) {
          setMode("signin");
          setError("Account created — please sign in.");
          return;
        }
        onSuccess?.();
      } else {
        const res = await signIn("credentials", {
          email: email.trim().toLowerCase(),
          password,
          redirect: false,
        });
        if (res?.error) {
          setError("Email or password is incorrect.");
          return;
        }
        onSuccess?.();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    resetFeedback();
    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      if (!auth) {
        setError("Google sign-in is not configured.");
        return;
      }

      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      const idToken = await credential.user.getIdToken();
      const res = await signIn("firebase", {
        idToken,
        redirect: false,
        callbackUrl,
      });

      if (!res?.ok || res.error) {
        await clearFirebaseClientSession();
        setError("Google sign-in could not be completed. Please try again.");
        return;
      }
      onSuccess?.();
    } catch (err) {
      await clearFirebaseClientSession();
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  const nameId = `${fieldId}-name`;
  const emailId = `${fieldId}-email`;
  const passwordId = `${fieldId}-password`;
  const Heading = headingLevel;

  return (
    <div>
      <p className="eyebrow">Welcome</p>
      <Heading className="mt-2 font-display text-3xl text-ink">
        {mode === "signup" ? "Create your account" : "Sign in"}
      </Heading>
      <p className="mt-2 text-sm text-muted">
        Sign in to track orders and save your favourite frames.
      </p>

      {notice ? (
        <p
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl bg-background px-4 py-3 text-sm font-medium text-ink"
        >
          <CheckIcon width={16} height={16} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </p>
      ) : null}

      {googleEnabled ? (
        <>
          <button
            type="button"
            onClick={() => void handleGoogle()}
            disabled={busy}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-surface disabled:opacity-60"
          >
            <GoogleIcon width={18} height={18} />
            Continue with Google
          </button>

          <div className="mt-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-muted">
            <span className="h-px flex-1 bg-border" />
            or use email
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : null}

      <form onSubmit={handleEmail} className="mt-6 space-y-3">
        {mode === "signup" ? (
          <div>
            <label
              htmlFor={nameId}
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink"
            >
              Name
            </label>
            <input
              id={nameId}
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
          <label
            htmlFor={emailId}
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink"
          >
            Email
          </label>
          <input
            id={emailId}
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
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor={passwordId}
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-ink"
            >
              Password
            </label>
            {mode === "signin" ? (
              <Link
                href="/forgot-password"
                onClick={() => onNavigate?.()}
                className="text-xs font-medium text-muted underline decoration-border-strong decoration-2 underline-offset-4 transition-colors hover:text-accent"
              >
                Forgot password?
              </Link>
            ) : null}
          </div>
          <input
            id={passwordId}
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={mode === "signup" ? 6 : undefined}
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

      {error ? (
        <p role="alert" className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
          {error}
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
