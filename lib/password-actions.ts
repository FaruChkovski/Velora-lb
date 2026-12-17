"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import {
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
} from "@/lib/mail";
import {
  PASSWORD_RESET_TTL_MINUTES,
  hashPasswordResetToken,
  issuePasswordResetToken,
} from "@/lib/password-reset";
import { getSiteUrl } from "@/lib/site-url";
import {
  firstIssueMessage,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";

export type RequestPasswordResetResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

export type ResetPasswordErrorCode = "INVALID_TOKEN" | "VALIDATION" | "ERROR";

export type ResetPasswordResult =
  | { ok: true; message: string }
  | { ok: false; code: ResetPasswordErrorCode; error: string };

/** Same text for existing and non-existing accounts — prevents user enumeration. */
const GENERIC_REQUEST_MESSAGE =
  "If an account exists for that email, we've sent a link to reset your password. Check your inbox and spam folder.";

const INVALID_TOKEN_MESSAGE =
  "This reset link is invalid or has expired. Please request a new one.";

/** Floors the response time so account existence can't be inferred from latency. */
const MIN_RESPONSE_MS = 350;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Starts the forgot-password flow. Always resolves with the same generic
 * message for valid emails, whether or not the account exists, whether the
 * email send fails, and whether the resend cooldown is active.
 */
export async function requestPasswordReset(
  email: string,
): Promise<RequestPasswordResetResult> {
  const startedAt = Date.now();

  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) {
    return {
      ok: false,
      error: firstIssueMessage(parsed.error, "Enter a valid email address."),
    };
  }

  const cleanEmail = parsed.data.email;

  try {
    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true, email: true, name: true },
    });

    if (user?.email) {
      const issued = await issuePasswordResetToken(user.id);
      if (issued.status === "issued") {
        const resetUrl = `${getSiteUrl()}/reset-password?token=${encodeURIComponent(issued.token)}`;
        try {
          await sendPasswordResetEmail({
            to: user.email,
            name: user.name,
            resetUrl,
            expiresInMinutes: PASSWORD_RESET_TTL_MINUTES,
          });
        } catch (error) {
          // Never surface delivery failures to the client: that would reveal
          // that the account exists. Log for operators instead.
          console.error("[password-reset] Failed to send reset email:", error);
        }
      }
    }
  } catch (error) {
    console.error("[password-reset] Request failed:", error);
  }

  const elapsed = Date.now() - startedAt;
  if (elapsed < MIN_RESPONSE_MS) {
    await delay(MIN_RESPONSE_MS - elapsed);
  }

  return { ok: true, message: GENERIC_REQUEST_MESSAGE };
}

/**
 * Completes the reset: validates the token + expiry, hashes the new password
 * with bcrypt, consumes the token atomically and invalidates every other
 * outstanding reset token for that user.
 */
export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<ResetPasswordResult> {
  const parsed = resetPasswordSchema.safeParse({ token, newPassword });
  if (!parsed.success) {
    const tokenIssue = parsed.error.issues.find(
      (issue) => issue.path[0] === "token",
    );
    if (tokenIssue) {
      return { ok: false, code: "INVALID_TOKEN", error: INVALID_TOKEN_MESSAGE };
    }
    return {
      ok: false,
      code: "VALIDATION",
      error: firstIssueMessage(parsed.error, "Please choose a stronger password."),
    };
  }

  const tokenHash = hashPasswordResetToken(parsed.data.token);

  try {
    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    const now = new Date();

    const updatedUser = await prisma.$transaction(async (tx) => {
      const record = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true, expiresAt: true },
      });
      if (!record) return null;

      if (record.expiresAt.getTime() <= now.getTime()) {
        await tx.passwordResetToken.deleteMany({ where: { id: record.id } });
        return null;
      }

      // Conditional delete makes single-use atomic: a concurrent request with
      // the same token deletes 0 rows and fails.
      const consumed = await tx.passwordResetToken.deleteMany({
        where: { id: record.id, expiresAt: { gt: now } },
      });
      if (consumed.count !== 1) return null;

      const user = await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash },
        select: { id: true, email: true, name: true },
      });

      // Invalidate any other outstanding reset tokens for this account.
      await tx.passwordResetToken.deleteMany({
        where: { userId: record.userId },
      });

      return user;
    });

    if (!updatedUser) {
      return { ok: false, code: "INVALID_TOKEN", error: INVALID_TOKEN_MESSAGE };
    }

    if (updatedUser.email) {
      try {
        await sendPasswordChangedEmail({
          to: updatedUser.email,
          name: updatedUser.name,
        });
      } catch (error) {
        // The password change already succeeded — a missing notification email
        // must not turn the reset into an error.
        console.error(
          "[password-reset] Failed to send password-changed email:",
          error,
        );
      }
    }

    return {
      ok: true,
      message: "Your password has been updated. You can now sign in.",
    };
  } catch (error) {
    console.error("[password-reset] Reset failed:", error);
    return {
      ok: false,
      code: "ERROR",
      error: "We couldn't reset your password right now. Please try again.",
    };
  }
}
