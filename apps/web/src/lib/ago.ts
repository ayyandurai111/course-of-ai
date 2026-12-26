// "today", "3 days ago", "2 months ago": a short, honest freshness label for a date.
export function ago(
  iso: string | null | undefined,
  now: number = Date.now(),
): string | null {
  const t = iso ? Date.parse(iso) : NaN;
  if (Number.isNaN(t)) return null;
  const days = Math.floor((now - t) / 86_400_000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months < 12
    ? `${months} ${months === 1 ? "month" : "months"} ago`
    : "over a year ago";
}

// "29 Oct 2026"
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
