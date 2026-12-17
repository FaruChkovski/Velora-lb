/**
 * Only allow same-origin, path-relative redirect targets. Rejects absolute
 * URLs, protocol-relative URLs (`//evil.com`), backslash tricks and control
 * characters so `callbackUrl` can never become an open redirect.
 */
export function safeCallbackUrl(
  value: string | null | undefined,
  fallback = "/",
): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  return trimmed;
}

/** Build the login URL for a protected destination. */
export function loginUrlFor(callbackUrl?: string | null): string {
  const safe = safeCallbackUrl(callbackUrl, "/");
  return safe === "/"
    ? "/login"
    : `/login?callbackUrl=${encodeURIComponent(safe)}`;
}
