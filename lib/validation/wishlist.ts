import { z } from "zod";

export const wishlistItemIdSchema = z
  .string()
  .trim()
  .min(1, "Invalid product.")
  .max(128, "Invalid product.");

export const toggleWishlistSchema = z.object({
  itemId: wishlistItemIdSchema,
});

export type ToggleWishlistInput = z.infer<typeof toggleWishlistSchema>;
