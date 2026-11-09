// How the dashboard course card talks about the access period. Pure code, so it is unit tested.
// The server decides everything (end date, days left, expired or not, from ITS clock); this only words it.

export const durationLabel = (months: number) => (months === 6 ? "6-month" : months === 12 ? "1-year" : "");

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

// "5 months left", "12 days left", "1 day left", "ends today"
export function timeLeft(days: number): string {
  if (days <= 0) return "ends today";
  if (days === 1) return "1 day left";
  if (days >= 60) return `${Math.floor(days / 30)} months left`;
  return `${days} days left`;
}

export type AccessLine = { text: string; tone: "ok" | "soon" } | null;

// The line on an enrolled course card. null when the course has no end date (older enrollments, admins).
export function accessLine(c: {
  durationMonths: number;
  expiresAt: string | null;
  daysLeft: number | null;
}): AccessLine {
  if (!c.expiresAt || c.daysLeft === null) return null;
  const kind = durationLabel(c.durationMonths);
  const text = `${kind ? `${kind} access · ` : ""}valid until ${date(c.expiresAt)} · ${timeLeft(c.daysLeft)}`;
  return { text, tone: c.daysLeft <= 30 ? "soon" : "ok" };
}

// The line for a course whose access period ended.
export const expiredLine = (expiredAt: string) => `Your access ended on ${date(expiredAt)}.`;
