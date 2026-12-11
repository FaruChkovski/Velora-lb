import type { Destination, OrderStatus } from "@prisma/client";
import {
  DESTINATION_LABELS,
  EXPIRY_BADGES,
  EXPIRY_LABELS,
  ORDER_STATUS_BADGES,
  ORDER_STATUS_LABELS,
  type ExpiryState,
} from "@/lib/admin/labels";

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={ORDER_STATUS_BADGES[status]}>{ORDER_STATUS_LABELS[status]}</span>;
}

export function DestinationPill({ destination }: { destination: Destination }) {
  return (
    <span className="inline-flex items-center rounded-full bg-background-alt px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted ring-1 ring-border">
      {DESTINATION_LABELS[destination]}
    </span>
  );
}

export function ExpiryBadge({ state }: { state: ExpiryState }) {
  return <span className={EXPIRY_BADGES[state]}>{EXPIRY_LABELS[state]}</span>;
}
