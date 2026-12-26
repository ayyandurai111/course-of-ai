// Day buckets for the admin charts. Pure code, no imports. Days are UTC dates (YYYY-MM-DD).
export const DAY_MS = 24 * 3600 * 1000;

export const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// The last `days` days, oldest first, ending with today. Each has a count of the timestamps that fall in it.
export function dayBuckets(
  timestamps: (string | null | undefined)[],
  days: number,
  now = Date.now(),
): { date: string; count: number }[] {
  const out = Array.from({ length: days }, (_, i) => ({
    date: dayKey(now - (days - 1 - i) * DAY_MS),
    count: 0,
  }));
  const index = new Map(out.map((b, i) => [b.date, i]));
  for (const t of timestamps) {
    if (!t) continue;
    const ms = Date.parse(t);
    if (Number.isNaN(ms)) continue;
    const i = index.get(dayKey(ms));
    if (i !== undefined) out[i].count++;
  }
  return out;
}

// ---- Access periods -------------------------------------------------------------------------------------
// A plan is sold for 1, 3, 6 or 12 months. Nothing else is allowed (the database enforces it too).
export const PLAN_DURATIONS = [1, 3, 6, 12] as const;
export type PlanDuration = (typeof PLAN_DURATIONS)[number];
export const isPlanDuration = (v: unknown): v is PlanDuration =>
  PLAN_DURATIONS.some((d) => d === v);
// A course an admin gives to one learner by hand (no plan) lasts this long.
export const GRANT_MONTHS = 12;

// `ms` plus whole calendar months, in UTC. A start on the 31st never spills into the next month:
// 31 Aug + 6 months is 28 Feb (or 29), not 3 Mar. Returns an ISO text, the same format the database stores.
export function addMonths(ms: number, months: number): string {
  const d = new Date(ms);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString();
}

// When access that starts at `now` ends. An unknown or missing duration falls back to one year.
export const expiryFor = (durationMonths: unknown, now = Date.now()): string =>
  addMonths(
    now,
    isPlanDuration(durationMonths) ? durationMonths : GRANT_MONTHS,
  );

// An enrollment with no end date never expires. Otherwise it is over once that moment has passed.
export function isExpired(
  expiresAt: string | null | undefined,
  now = Date.now(),
): boolean {
  if (!expiresAt) return false;
  const t = Date.parse(expiresAt);
  return !Number.isNaN(t) && t <= now;
}

// Whole days left (rounded up, so "1" means less than a day is still left). null = no end date.
export function daysLeft(
  expiresAt: string | null | undefined,
  now = Date.now(),
): number | null {
  if (!expiresAt) return null;
  const t = Date.parse(expiresAt);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.ceil((t - now) / DAY_MS));
}
