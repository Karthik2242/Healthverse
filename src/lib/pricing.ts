/** Shared between server and client: no secrets, no I/O. */

export function payableAmount(sellingPrice: number, gst: number) {
  return Math.round(sellingPrice * (1 + gst / 100));
}

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** "9297" -> "9,297" (no currency symbol; the UI adds its own ₹). */
export function formatAmount(value: number) {
  return inr.format(value);
}

export const PHONE_PATTERN = /^[6-9]\d{9}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
