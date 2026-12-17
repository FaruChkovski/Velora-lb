"use client";

import { useOptimistic, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { HeartIcon } from "@/components/icons";
import { loginUrlFor } from "@/lib/auth-redirect";
import { toast } from "@/lib/toast";
import { toggleWishlist } from "@/lib/wishlist-actions";
import { useIsWishlisted, useWishlistStore } from "@/lib/wishlist-store";

export type WishlistButtonVariant = "icon" | "icon-lg" | "pill";

const GENERIC_ERROR =
  "We couldn't update your wishlist right now. Please try again.";

export function WishlistButton({
  itemId,
  initialIsWishlisted = false,
  productName,
  variant = "icon",
  className = "",
}: {
  itemId: string;
  initialIsWishlisted?: boolean;
  productName?: string;
  variant?: WishlistButtonVariant;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useSession();
  const isWishlisted = useIsWishlisted(itemId, initialIsWishlisted);
  const setWishlisted = useWishlistStore((state) => state.setWishlisted);
  const [optimisticWishlisted, setOptimisticWishlisted] =
    useOptimistic(isWishlisted);
  const [pending, startTransition] = useTransition();

  const label = optimisticWishlisted
    ? productName
      ? `Remove ${productName} from wishlist`
      : "Remove from wishlist"
    : productName
      ? `Add ${productName} to wishlist`
      : "Add to wishlist";

  function handleClick() {
    if (pending) return;
    if (status !== "authenticated") {
      router.push(loginUrlFor(pathname));
      return;
    }

    const next = !optimisticWishlisted;
    startTransition(async () => {
      setOptimisticWishlisted(next);
      let result;
      try {
        result = await toggleWishlist(itemId);
      } catch {
        toast.error(GENERIC_ERROR);
        return;
      }

      if (!result.ok) {
        if (result.code === "UNAUTHENTICATED") {
          router.push(loginUrlFor(pathname));
          return;
        }
        toast.error(result.error);
        return;
      }

      setWishlisted(itemId, result.wishlisted);
      toast.success(
        result.wishlisted
          ? "Added to your wishlist."
          : "Removed from your wishlist.",
      );
      if (pathname === "/wishlist") router.refresh();
    });
  }

  const iconSize = variant === "icon-lg" ? 22 : variant === "pill" ? 16 : 18;
  const shared =
    "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60";

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={optimisticWishlisted}
        aria-busy={pending || undefined}
        className={[
          shared,
          "h-14 rounded-full border px-6 text-sm",
          optimisticWishlisted
            ? "border-accent/50 bg-accent-soft text-accent hover:border-ink hover:bg-ink hover:text-surface"
            : "border-border bg-surface text-ink hover:border-ink hover:bg-ink hover:text-surface",
          className,
        ].join(" ")}
      >
        <HeartIcon
          width={iconSize}
          height={iconSize}
          fill={optimisticWishlisted ? "currentColor" : "none"}
          className="shrink-0"
        />
        <span>
          {optimisticWishlisted ? "Saved to wishlist" : "Add to wishlist"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={optimisticWishlisted}
      aria-label={label}
      aria-busy={pending || undefined}
      title={label}
      className={[
        shared,
        "rounded-full border shadow-md shadow-ink/10 backdrop-blur",
        variant === "icon-lg" ? "h-12 w-12" : "h-10 w-10",
        optimisticWishlisted
          ? "border-accent/40 bg-surface/95 text-accent"
          : "border-border bg-surface/90 text-ink hover:border-ink/30 hover:text-accent",
        className,
      ].join(" ")}
    >
      <HeartIcon
        width={iconSize}
        height={iconSize}
        fill={optimisticWishlisted ? "currentColor" : "none"}
      />
    </button>
  );
}
