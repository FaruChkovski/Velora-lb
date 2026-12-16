"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { registerWithCredentials } from "@/lib/auth-actions";
import {
  clearFirebaseClientSession,
  firebaseConfigured,
  getFirebaseAuth,
} from "@/lib/firebase";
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

export function SignInButton() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useScrollLock(open);
  useFocusTrap(panelRef, open, close);

  async function handleSignOut() {
    await clearFirebaseClientSession();
    await signOut({ callbackUrl: "/" });
  }

  if (status !== "loading" && session?.user) {
    const isAdmin = session.user.role === "ADMIN";
    return (
      <span className="inline-flex items-center gap-2">
        {isAdmin ? (
          <Link
            href="/admin"
            className="hidden h-11 items-center rounded-full border border-hero-foreground/20 bg-hero-foreground/5 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero lg:inline-flex"
          >
            Admin
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => void handleSignOut()}
          aria-label={`Sign out ${session.user.name ?? session.user.email ?? ""}`}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/5 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground"
        >
          <UserIcon width={18} height={18} />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </span>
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
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const googleEnabled = firebaseConfigured;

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
        }
      } else {
        const res = await signIn("credentials", {
          email: email.trim().toLowerCase(),
          password,
          redirect: false,
        });
        if (res?.error) {
          setError("Email or password is incorrect.");
        }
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
        setBusy(false);
        return;
      }

      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      const idToken = await credential.user.getIdToken();
      const res = await signIn("firebase", {
        idToken,
        redirect: false,
        callbackUrl: "/",
      });

      if (!res?.ok || res.error) {
        await clearFirebaseClientSession();
        setError("Google sign-in could not be completed. Please try again.");
        setBusy(false);
      }
    } catch (err) {
      await clearFirebaseClientSession();
      setError(mapFirebaseAuthError(err));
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

      {googleEnabled ? (
        <>
          <button
            type="button"
            onClick={handleGoogle}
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
