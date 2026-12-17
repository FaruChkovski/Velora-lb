import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password",
  description:
    "Request a secure link to reset the password for your Velora account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthCard>
      <p className="eyebrow">Account recovery</p>
      <h1 className="mt-2 font-display text-3xl text-ink">
        Forgot your password?
      </h1>
      <p className="mt-2 text-sm text-muted">
        Enter the email linked to your Velora account and we&apos;ll send you a
        secure link to choose a new password.
      </p>
      <ForgotPasswordForm />
    </AuthCard>
  );
}
