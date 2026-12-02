/** Format a USD amount, e.g. 34.99 -> "$34.99". Stable across server & client. */
export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
