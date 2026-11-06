// Small display helpers for the admin pages. Pure code, so it is unit tested.

// "5 min ago", "3 h ago", "12 days ago". `now` can be set in tests.
export function ago(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "never";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "never";
  const mins = Math.max(0, Math.round((now - ms) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 60 / 24)} days ago`;
}

// "25 Oct 2026". UTC, so the same date shows for every admin.
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const longDate = (iso: string | null | undefined) =>
  iso && !Number.isNaN(Date.parse(iso)) ? new Date(iso).toUTCString() : "";

export const stoppedAt = (
  r: { lesson: number; step: number; total: number } | null,
) => (r ? `lesson ${r.lesson}, step ${r.step} of ${r.total}` : "—");

export const SORTS = [
  { value: "joined:desc", label: "Newest first" },
  { value: "joined:asc", label: "Oldest first" },
  { value: "active:desc", label: "Most recently active" },
  { value: "active:asc", label: "Least recently active" },
  { value: "progress:desc", label: "Highest progress" },
  { value: "progress:asc", label: "Lowest progress" },
] as const;

// Saves text as a file. A Blob link is a normal download for the browser, so it works under our strict
// Content-Security-Policy (no inline script, no data: link needed).
export function downloadText(
  filename: string,
  text: string,
  type = "text/csv;charset=utf-8",
) {
  // The leading BOM makes Excel read the file as UTF-8 (names with accents stay correct).
  const blob = new Blob(["﻿", text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
