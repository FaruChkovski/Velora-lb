import type {
  Destination,
  LensType,
  OrderStatus,
  ProductKind,
} from "@prisma/client";
import { EXPIRY_WARNING_DAYS } from "@/lib/admin/constants";

/** Canonical status labels — never scatter literals in components. */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  SHIPPED: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/** Tab label for SHIPPED differs from badge label (see plan §4 note). */
export const ORDER_TAB_LABELS: Record<OrderStatus, string> = {
  ...ORDER_STATUS_LABELS,
  SHIPPED: "Shipped",
};

export const ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

const badgeBase =
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ring-1";

export const ORDER_STATUS_BADGES: Record<OrderStatus, string> = {
  PENDING: `${badgeBase} bg-gold/15 text-ink ring-gold/40`,
  CONFIRMED: `${badgeBase} bg-surface text-ink ring-border-strong`,
  SHIPPED: `${badgeBase} bg-ink text-surface ring-ink`,
  DELIVERED: `${badgeBase} bg-background-alt text-muted ring-border`,
  CANCELLED: `${badgeBase} bg-accent text-surface ring-accent`,
};

export const DESTINATION_LABELS: Record<Destination, string> = {
  TRIPOLI: "Tripoli",
  WORLDWIDE: "Worldwide",
};

export const KIND_LABELS: Record<ProductKind, string> = {
  FRAMES: "Frames",
  LENSES: "Contact lenses",
  SOLUTIONS: "Solution",
};

export const LENS_TYPE_LABELS: Record<LensType, string> = {
  DAILY: "Daily",
  MONTHLY: "Monthly",
  TORIC: "Toric",
  MULTIPURPOSE: "Multipurpose",
  SALINE: "Saline",
  DROPS: "Drops",
};

export type ExpiryState = "expired" | "expiring" | "safe";

/**
 * Admin expiry classification (6-month window). Distinct from the storefront
 * 60-day "Expires soon" card label — do not unify the thresholds.
 */
export function expiryState(
  expiresAtIso: string | null,
  now: Date,
): ExpiryState | null {
  if (!expiresAtIso) return null;
  const end = new Date(`${expiresAtIso.slice(0, 10)}T23:59:59.999Z`).getTime();
  if (Number.isNaN(end)) return null;
  if (end < now.getTime()) return "expired";
  const days = (end - now.getTime()) / 86_400_000;
  return days <= EXPIRY_WARNING_DAYS ? "expiring" : "safe";
}

export const EXPIRY_LABELS: Record<ExpiryState, string> = {
  expired: "Expired",
  expiring: "Expiring < 6 Months",
  safe: "Safe",
};

export const EXPIRY_BADGES: Record<ExpiryState, string> = {
  expired: `${badgeBase} bg-accent text-surface ring-accent`,
  expiring: `${badgeBase} bg-gold/15 text-ink ring-gold/40`,
  safe: `${badgeBase} bg-background-alt text-muted ring-border`,
};
