/**
 * Transactional email templates. Inline CSS + table layout so they render
 * consistently in Gmail, Outlook and Apple Mail; every interpolation is
 * HTML-escaped. Each template returns both HTML and a plain-text alternative.
 */

const COLORS = {
  page: "#efe6d8",
  card: "#fffaf3",
  border: "#e2d5c1",
  ink: "#1e1b18",
  muted: "#5f564c",
  subtle: "#8a7f72",
  hero: "#222222",
  heroText: "#fdf8f1",
  accent: "#8f4c2c",
} as const;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function firstName(name?: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return "";
  return trimmed.split(/\s+/)[0] ?? "";
}

function greeting(name?: string | null): string {
  const first = firstName(name);
  return first ? `Hi ${first},` : "Hi there,";
}

type EmailLayoutOptions = {
  preheader: string;
  heading: string;
  bodyHtml: string;
  footerNote: string;
};

function renderEmailLayout({
  preheader,
  heading,
  bodyHtml,
  footerNote,
}: EmailLayoutOptions): string {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${COLORS.page};color:${COLORS.ink};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      ${escapeHtml(preheader)}
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${COLORS.page};padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:${COLORS.card};border:1px solid ${COLORS.border};border-radius:20px;overflow:hidden;">
            <tr>
              <td style="background-color:${COLORS.hero};padding:22px 32px;">
                <span style="font-size:14px;font-weight:600;letter-spacing:6px;text-transform:uppercase;color:${COLORS.heroText};">Velora</span>
                <span style="float:right;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${COLORS.heroText};opacity:0.6;padding-top:3px;">Eyewear</span>
              </td>
            </tr>
            <tr>
              <td style="padding:36px 32px 28px 32px;">
                <h1 style="margin:0 0 18px 0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.2;color:${COLORS.ink};">${escapeHtml(heading)}</h1>
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 26px 32px;border-top:1px solid ${COLORS.border};">
                <p style="margin:0 0 6px 0;font-size:11px;line-height:1.6;color:${COLORS.subtle};">${escapeHtml(footerNote)}</p>
                <p style="margin:0;font-size:11px;line-height:1.6;color:${COLORS.subtle};">Velora Eyewear · Tripoli · Worldwide shipping</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function paragraph(html: string, options?: { muted?: boolean }): string {
  const color = options?.muted ? COLORS.subtle : COLORS.muted;
  const size = options?.muted ? "12px" : "15px";
  return `<p style="margin:0 0 16px 0;font-size:${size};line-height:1.65;color:${color};">${html}</p>`;
}

function button(label: string, href: string): string {
  const safeHref = escapeHtml(href);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
    <tr>
      <td style="border-radius:999px;background-color:${COLORS.ink};">
        <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 30px;font-size:12px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${COLORS.heroText};text-decoration:none;border-radius:999px;">${escapeHtml(label)}</a>
      </td>
    </tr>
  </table>`;
}

export type EmailTemplate = {
  subject: string;
  html: string;
  text: string;
};

export function passwordResetEmailTemplate({
  name,
  resetUrl,
  expiresInMinutes,
}: {
  name?: string | null;
  resetUrl: string;
  expiresInMinutes: number;
}): EmailTemplate {
  const subject = "Reset your Velora password";
  const hi = escapeHtml(greeting(name));
  const expiryLabel =
    expiresInMinutes === 60 ? "1 hour" : `${expiresInMinutes} minutes`;

  const bodyHtml = [
    paragraph(hi),
    paragraph(
      `We received a request to reset the password for your Velora account. Use the button below to choose a new one. This link expires in <strong style="color:${COLORS.ink};">${escapeHtml(expiryLabel)}</strong> and can only be used once.`,
    ),
    button("Reset password", resetUrl),
    paragraph(
      `If the button doesn't work, copy and paste this link into your browser:<br /><a href="${escapeHtml(resetUrl)}" target="_blank" rel="noopener noreferrer" style="color:${COLORS.accent};word-break:break-all;">${escapeHtml(resetUrl)}</a>`,
      { muted: true },
    ),
    paragraph(
      "If you didn't request a password reset, you can safely ignore this email — your password will not change.",
      { muted: true },
    ),
  ].join("");

  const html = renderEmailLayout({
    preheader: `Reset your Velora password — link expires in ${expiryLabel}.`,
    heading: "Reset your password",
    bodyHtml,
    footerNote:
      "You received this email because a password reset was requested for your Velora account.",
  });

  const text = [
    greeting(name),
    "",
    "We received a request to reset the password for your Velora account.",
    "",
    `Reset your password (expires in ${expiryLabel}, single use):`,
    resetUrl,
    "",
    "If you didn't request a password reset, you can safely ignore this email — your password will not change.",
    "",
    "— Velora Eyewear",
  ].join("\n");

  return { subject, html, text };
}

export function passwordChangedEmailTemplate({
  name,
  loginUrl,
}: {
  name?: string | null;
  loginUrl: string;
}): EmailTemplate {
  const subject = "Your Velora password was changed";
  const hi = escapeHtml(greeting(name));

  const bodyHtml = [
    paragraph(hi),
    paragraph(
      "The password for your Velora account was just changed. You can now sign in with your new password.",
    ),
    button("Sign in", loginUrl),
    paragraph(
      "If you didn't make this change, reset your password immediately from the sign-in page and contact us at <a href=\"mailto:hello@velora-lb.com\" style=\"color:${COLORS.accent};\">hello@velora-lb.com</a>.",
      { muted: true },
    ),
  ].join("");

  const html = renderEmailLayout({
    preheader: "The password for your Velora account was changed.",
    heading: "Your password was changed",
    bodyHtml,
    footerNote:
      "You received this email because the password for your Velora account was updated.",
  });

  const text = [
    greeting(name),
    "",
    "The password for your Velora account was just changed. You can now sign in with your new password:",
    loginUrl,
    "",
    "If you didn't make this change, reset your password immediately from the sign-in page and contact us at hello@velora-lb.com.",
    "",
    "— Velora Eyewear",
  ].join("\n");

  return { subject, html, text };
}
