/** Free shipping threshold (source today: FREE_SHIPPING_THRESHOLD = 75 in CartDrawer). */
export const FREE_SHIPPING_THRESHOLD_CENTS = 7500;

/** Stock at or below this count is flagged low in admin. */
export const LOW_STOCK_THRESHOLD = 3;

/** Lens-care expiry warning window for admin (storefront keeps its 60-day rule). */
export const EXPIRY_WARNING_DAYS = 180;

export const SHIPPING_FLAT_CENTS = { TRIPOLI: 500, WORLDWIDE: 1500 } as const;
