import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72; // bcrypt's effective input limit

/** Email normalized for case-insensitive lookups (stored emails are lowercase). */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."))
  .refine((value) => value.length <= 254, {
    message: "Email address is too long.",
  });

export const passwordSchema = z
  .string()
  .min(
    MIN_PASSWORD_LENGTH,
    `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
  )
  .max(
    MAX_PASSWORD_LENGTH,
    `Password must be at most ${MAX_PASSWORD_LENGTH} characters.`,
  )
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    message: "Password is too long.",
  });

/** Raw reset tokens are 32 random bytes encoded as base64url (43 chars). */
export const passwordResetTokenSchema = z
  .string()
  .trim()
  .min(20, "This reset link is invalid.")
  .max(256, "This reset link is invalid.")
  .regex(/^[A-Za-z0-9_-]+$/, "This reset link is invalid.");

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: passwordResetTokenSchema,
  newPassword: passwordSchema,
});

export const resetPasswordFormSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;

export function firstIssueMessage(
  error: z.ZodError,
  fallback = "Please check your input and try again.",
): string {
  return error.issues[0]?.message ?? fallback;
}

/** First error per top-level field, keyed by field name. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
