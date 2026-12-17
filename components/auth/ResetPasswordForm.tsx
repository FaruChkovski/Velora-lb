"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ResetLinkError } from "@/components/auth/ResetLinkError";
import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { resetPassword } from "@/lib/password-actions";
import { toast } from "@/lib/toast";
import {
  MIN_PASSWORD_LENGTH,
  fieldErrorsFrom,
  firstIssueMessage,
  resetPasswordFormSchema,
} from "@/lib/validation/auth";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 pr-12 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface";

type FieldErrors = {
  newPassword?: string;
  confirmPassword?: string;
};

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [invalidMessage, setInvalidMessage] = useState<string | null>(null);
  const fieldId = useId();

  const passwordId = `${fieldId}-new-password`;
  const confirmId = `${fieldId}-confirm-password`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError(null);

    const parsed = resetPasswordFormSchema.safeParse({
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFrom(parsed.error);
      setErrors({
        newPassword: fieldErrors.newPassword,
        confirmPassword: fieldErrors.confirmPassword,
      });
      toast.error(firstIssueMessage(parsed.error, "Please check your new password."));
      return;
    }

    setBusy(true);
    try {
      const result = await resetPassword(token, parsed.data.newPassword);
      if (!result.ok) {
        if (result.code === "INVALID_TOKEN") {
          setInvalidMessage(result.error);
          toast.error(result.error);
          return;
        }
        if (result.code === "VALIDATION") {
          setErrors({ newPassword: result.error });
        } else {
          setFormError(result.error);
        }
        toast.error(result.error);
        return;
      }

      toast.success("Password updated. Redirecting to sign in…");
      router.replace("/login?reset=success");
    } catch {
      const message = "We couldn't reset your password right now. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  if (invalidMessage) {
    return <ResetLinkError message={invalidMessage} />;
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
      <div>
        <label
          htmlFor={passwordId}
          className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink"
        >
          New password
        </label>
        <div className="relative">
          <input
            id={passwordId}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (errors.newPassword) {
                setErrors((prev) => ({ ...prev, newPassword: undefined }));
              }
            }}
            placeholder="••••••••"
            aria-invalid={errors.newPassword ? true : undefined}
            aria-describedby={
              errors.newPassword
                ? `${passwordId}-error`
                : `${passwordId}-hint`
            }
            className={[
              inputClass,
              errors.newPassword ? "border-accent/60 focus:border-accent" : "",
            ].join(" ")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide new password" : "Show new password"}
            aria-controls={passwordId}
            aria-pressed={showPassword}
            className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-background-alt hover:text-ink"
          >
            {showPassword ? (
              <EyeOffIcon width={18} height={18} />
            ) : (
              <EyeIcon width={18} height={18} />
            )}
          </button>
        </div>
        {errors.newPassword ? (
          <p id={`${passwordId}-error`} role="alert" className="mt-2 text-xs font-medium text-accent">
            {errors.newPassword}
          </p>
        ) : (
          <p id={`${passwordId}-hint`} className="mt-2 text-xs text-muted">
            Use at least {MIN_PASSWORD_LENGTH} characters.
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={confirmId}
          className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink"
        >
          Confirm new password
        </label>
        <div className="relative">
          <input
            id={confirmId}
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) {
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }
            }}
            placeholder="••••••••"
            aria-invalid={errors.confirmPassword ? true : undefined}
            aria-describedby={
              errors.confirmPassword ? `${confirmId}-error` : undefined
            }
            className={[
              inputClass,
              errors.confirmPassword ? "border-accent/60 focus:border-accent" : "",
            ].join(" ")}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((value) => !value)}
            aria-label={showConfirm ? "Hide confirmed password" : "Show confirmed password"}
            aria-controls={confirmId}
            aria-pressed={showConfirm}
            className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-background-alt hover:text-ink"
          >
            {showConfirm ? (
              <EyeOffIcon width={18} height={18} />
            ) : (
              <EyeIcon width={18} height={18} />
            )}
          </button>
        </div>
        {errors.confirmPassword ? (
          <p id={`${confirmId}-error`} role="alert" className="mt-2 text-xs font-medium text-accent">
            {errors.confirmPassword}
          </p>
        ) : null}
      </div>

      {formError ? (
        <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
          {formError}
        </p>
      ) : null}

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
        {busy ? "Updating…" : "Reset password"}
      </button>
    </form>
  );
}
