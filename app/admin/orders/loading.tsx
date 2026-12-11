import { TableSkeleton } from "@/components/admin/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="h-3 w-28 animate-pulse rounded bg-background-alt" />
      <div className="h-10 w-56 animate-pulse rounded bg-background-alt" />
      <TableSkeleton />
    </div>
  );
}
