import "server-only";
import { Resend } from "resend";
import {
  passwordChangedEmailTemplate,
  passwordResetEmailTemplate,
} from "@/lib/email/templates";
import { getSiteUrl } from "@/lib/site-url";

/**
 * Transactional email utility backed by Resend.
 *
 * Required env vars (see .env.example):
 *   RESEND_API_KEY  — server-only API key from https://resend.com/api-keys
 *   EMAIL_FROM      — verified sender, e.g. "Velora <hello@velora-lb.com>"
 *   EMAIL_REPLY_TO  — optional Reply-To address
 *
 * In development without RESEND_API_KEY, emails are logged to the server
 * console instead of being sent so flows (e.g. password reset links) remain
 * testable. In production a missing key throws and the caller decides how to
 * degrade safely.
 */

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

export type SendEmailResult = {
  /** Resend message id, or null when skipped in development. */
  id: string | null;
  skipped?: boolean;
};

/** Resend's shared test sender; replace via EMAIL_FROM once a domain is verified. */
const DEFAULT_FROM = "Velora <onboarding@resend.dev>";

let resendClient: Resend | null = null;

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Email service is not configured (missing RESEND_API_KEY).");
  }
  resendClient ??= new Resend(apiKey);
  return resendClient;
}

function fromAddress(): string {
  return process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
}

/** Low-level send used by every transactional email. */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        [
          "[mail] RESEND_API_KEY is not set — email was not sent (development only).",
          `To: ${input.to}`,
          `Subject: ${input.subject}`,
          input.text,
        ].join("\n"),
      );
      return { id: null, skipped: true };
    }
    throw new Error("Email service is not configured (missing RESEND_API_KEY).");
  }

  const replyTo = (input.replyTo ?? process.env.EMAIL_REPLY_TO?.trim()) || undefined;

  const { data, error } = await getResendClient().emails.send({
    from: fromAddress(),
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
    ...(replyTo ? { replyTo } : {}),
  });

  if (error) {
    throw new Error(`Email send failed: ${error.message}`);
  }
  return { id: data?.id ?? null };
}

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
  expiresInMinutes = 60,
}: {
  to: string;
  name?: string | null;
  resetUrl: string;
  expiresInMinutes?: number;
}): Promise<SendEmailResult> {
  const template = passwordResetEmailTemplate({
    name,
    resetUrl,
    expiresInMinutes,
  });
  return sendEmail({ to, ...template });
}

export async function sendPasswordChangedEmail({
  to,
  name,
}: {
  to: string;
  name?: string | null;
}): Promise<SendEmailResult> {
  const template = passwordChangedEmailTemplate({
    name,
    loginUrl: `${getSiteUrl()}/login`,
  });
  return sendEmail({ to, ...template });
}
