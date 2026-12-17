/**
 * Canonical site origin used in transactional email links. Prefer the public
 * site URL; fall back to Auth.js env vars and finally localhost for dev.
 */
export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    "http://localhost:3000";

  try {
    return new URL(raw).origin;
  } catch {
    return "http://localhost:3000";
  }
}
