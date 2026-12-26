// Prices are kept in the smallest unit (paise for INR). These helpers turn them into text and back.
// Pure code, so it is unit tested.

// Two-decimal currencies only (the same list as server/admin.ts). Razorpay must have the currency switched on.
export const CURRENCIES = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AED",
  "SGD",
  "AUD",
  "CAD",
] as const;

// 49900, "INR" -> "₹499". Whole amounts have no decimals; others show two.
export function formatMoney(cents: number, currency: string): string {
  const code = currency.toUpperCase();
  const major = cents / 100;
  const whole = Number.isInteger(major);
  try {
    return new Intl.NumberFormat(code === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${major.toFixed(whole ? 0 : 2)} ${code}`;
  }
}

// 1 -> "month", 3 -> "3 months", 12 -> "year". For "₹499 / month".
export const PERIODS = [1, 3, 6, 12] as const;
export const periodName = (months: number): string =>
  months === 1 ? "month" : months === 12 ? "year" : `${months} months`;
// 1 -> "1 month", 12 -> "1 year": for "access for ...".
export const periodLong = (months: number): string =>
  months === 12 ? "1 year" : months === 1 ? "1 month" : `${months} months`;
// "₹499 / month"
export const formatPlanPrice = (
  cents: number,
  currency: string,
  months: number,
): string => `${formatMoney(cents, currency)} / ${periodName(months)}`;

// What an admin typed ("499" or "499.50") -> 49900. Returns null for anything that is not a clean amount.
export function parsePrice(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

// 49900 -> "499", 49950 -> "499.50". For filling an input box.
export const priceInput = (cents: number): string =>
  cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);

// A typo like 4.99 instead of 499 would put a plan on sale for pennies. Changing an existing price to five
// times more, five times less, or to another currency needs a "yes" first.
// The server enforces the same rule (isBigChange in server/admin.ts), so this only decides when to ask.
export function isBigChange(
  prev: { priceCents: number; currency: string } | null,
  next: { priceCents: number; currency: string },
): boolean {
  if (!prev || prev.priceCents === 0 || next.priceCents === 0) return false;
  if (prev.currency.toLowerCase() !== next.currency.toLowerCase()) return true;
  const ratio = next.priceCents / prev.priceCents;
  return ratio < 0.2 || ratio > 5;
}
