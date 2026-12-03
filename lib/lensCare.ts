import type { Product } from "@/lib/products";

/**
 * Contact lenses and lens solutions.
 *
 * These are placeholder listings: replace the names, prices and `expiresAt`
 * dates with the real batch details from the supplier. Dates are ISO
 * `YYYY-MM-DD`; anything past its expiry date is hidden from the shop
 * automatically (see `isExpired` in `lib/products.ts`).
 */
export const LENS_CARE_PRODUCTS: Product[] = [
  {
    id: "lens-daily-clear-30",
    name: "Velora Daily Clear — 30 lenses",
    kind: "lenses",
    price: 24.99,
    expiresAt: "2027-10-31",
    meta: "Daily · 30 lenses",
    description:
      "Fresh lenses every morning, with a thin breathable profile that stays comfortable from the first coffee to the last light.",
    specs: [
      "30 daily disposable lenses per box",
      "58% water content hydrogel",
      "UV-filtering lens material",
      "Base curve 8.6 mm · diameter 14.2 mm",
    ],
  },
  {
    id: "lens-monthly-comfort-6",
    name: "Velora Monthly Comfort — 6 lenses",
    kind: "lenses",
    price: 39.99,
    compareAtPrice: 44.99,
    expiresAt: "2027-07-31",
    meta: "Monthly · 6 lenses",
    description:
      "A soft monthly lens with a high water content and a naturally wet surface — made for long days and easy routines.",
    specs: [
      "6 monthly lenses per box (3-month supply)",
      "62% water content silicone hydrogel",
      "High oxygen transmission",
      "Base curve 8.5 mm · diameter 14.0 mm",
    ],
  },
  {
    id: "lens-toric-astigmatism-6",
    name: "Velora Toric for Astigmatism — 6 lenses",
    kind: "lenses",
    price: 54.99,
    expiresAt: "2028-01-31",
    meta: "Toric · 6 lenses",
    description:
      "A stabilised toric design that keeps its position through blinks, for clear, steady vision with astigmatism.",
    specs: [
      "6 monthly toric lenses per box",
      "54% water content silicone hydrogel",
      "Precision stability design",
      "Base curve 8.6 mm · diameter 14.5 mm",
    ],
  },
  {
    id: "solution-multipurpose-360",
    name: "Velora Multipurpose Solution — 360 ml",
    kind: "solutions",
    price: 12.99,
    expiresAt: "2027-11-30",
    meta: "Multipurpose · 360 ml",
    description:
      "One bottle for cleaning, rinsing, storing and disinfecting soft contact lenses, with a sterile lens case included.",
    specs: [
      "Cleans, rinses, stores and disinfects",
      "For soft and silicone hydrogel lenses",
      "360 ml bottle with a sterile lens case",
      "Discard 90 days after opening",
    ],
  },
  {
    id: "solution-saline-rinse-500",
    name: "Velora Saline Rinse — 500 ml",
    kind: "solutions",
    price: 8.99,
    expiresAt: "2027-04-30",
    meta: "Saline · 500 ml",
    description:
      "A gentle, preservative-free saline rinse for a final clean after daily lens care and for rinsing your lens case.",
    specs: [
      "Preservative-free sterile saline",
      "For rinsing lenses and lens cases",
      "500 ml bottle",
      "Single use after opening the seal",
    ],
  },
  {
    id: "solution-rewetting-drops-15",
    name: "Velora Rewetting Drops — 15 ml",
    kind: "solutions",
    price: 9.99,
    expiresAt: "2027-01-31",
    meta: "Drops · 15 ml",
    description:
      "A pocket-sized drop that rehydrates lenses on the go — for air-conditioned offices, long drives and late evenings.",
    specs: [
      "Rewets and refreshes lenses in place",
      "For soft and rigid gas-permeable lenses",
      "15 ml dropper bottle",
      "Discard 60 days after opening",
    ],
  },
];
