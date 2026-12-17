import { connection } from "next/server";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { ResetLinkError } from "@/components/auth/ResetLinkError";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { validatePasswordResetToken } from "@/lib/password-reset";

export const instant = false;

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new password for your Velora account.",
  robots: { index: false, follow: false },
};

type ResetSearchParams = {
  token?: string | string[];
};

const INVALID_LINK_MESSAGE =
  "This reset link is invalid or has expired. Please request a new one.";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<ResetSearchParams>;
}) {
  await connection();
  const params = await searchParams;
  const rawToken = Array.isArray(params.token) ? params.token[0] : params.token;
  const token = typeof rawToken === "string" ? rawToken.trim() : "";

  let state: "valid" | "invalid" | "unavailable" = "invalid";
  if (token) {
    try {
      const result = await validatePasswordResetToken(token);
      state = result.valid ? "valid" : "invalid";
    } catch (error) {
      console.error("[password-reset] Failed to validate reset token:", error);
      state = "unavailable";
    }
  }

  if (state === "valid") {
    return (
      <AuthCard>
        <p className="eyebrow">Account recovery</p>
        <h1 className="mt-2 font-display text-3xl text-ink">
          Choose a new password
        </h1>
        <p className="mt-2 text-sm text-muted">
          Pick a strong password you haven&apos;t used before. You&apos;ll be
          asked to sign in again once it&apos;s updated.
        </p>
        <ResetPasswordForm token={token} />
      </AuthCard>
    );
  }

  if (state === "unavailable") {
    return (
      <AuthCard>
        <p className="eyebrow">Password reset</p>
        <h1 className="mt-2 font-display text-3xl text-ink">
          We couldn&apos;t verify this link
        </h1>
        <p className="mt-2 text-sm text-muted">
          Something went wrong on our end. Please try again in a moment, or
          request a fresh reset link.
        </p>
        <ResetLinkError message="We couldn't check this reset link right now. Please request a new one." />
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <p className="eyebrow">Password reset</p>
      <h1 className="mt-2 font-display text-3xl text-ink">
        Link expired or invalid
      </h1>
      <p className="mt-2 text-sm text-muted">
        Reset links expire after 60 minutes and can only be used once.
      </p>
      <ResetLinkError
        message={INVALID_LINK_MESSAGE}
        toastMessage={INVALID_LINK_MESSAGE}
      />
    </AuthCard>
  );
}
