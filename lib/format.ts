/** Format a USD amount, e.g. 34.99 -> "$34.99". Stable across server & client. */
export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/** Format integer cents (DB money) as USD, e.g. 3499 -> "$34.99". */
export function formatCents(cents: number): string {
  return formatPrice(cents / 100);
}

/**
 * Format an ISO date (`YYYY-MM-DD`) as "31 Aug 2027". Parsed in UTC and
 * formatted with a fixed locale so server and client output always match.
 */
export function formatExpiry(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
