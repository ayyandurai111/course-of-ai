// Time words for the Group study meeting cards.

// How long before the start a meeting opens for joining. The server uses the same number (EARLY_MS in server/meetings.ts).
export const JOIN_EARLY_MS = 10 * 60_000;

const two = (n: number) => String(n).padStart(2, "0");

// "1d 02:03:04", "02:03:04" or "03:04". Never negative: a time in the past reads "00:00".
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86_400);
  const h = Math.floor((total % 86_400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d}d ${two(h)}:${two(m)}:${two(s)}`;
  if (h > 0) return `${two(h)}:${two(m)}:${two(s)}`;
  return `${two(m)}:${two(s)}`;
}

export type MeetingPhase = "later" | "soon" | "live";

// later: too early to join · soon: the waiting room is open · live: it has started.
export function phaseOf(startsAt: number, now: number): MeetingPhase {
  if (now >= startsAt) return "live";
  return startsAt - now <= JOIN_EARLY_MS ? "soon" : "later";
}

// "Today 6:30 PM", "Tomorrow 9:00 AM" or "Fri 18 Dec, 6:30 PM", in the viewer's time zone.
export function whenText(startsAt: number, now: number): string {
  const d = new Date(startsAt);
  const time = d.toLocaleTimeString("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const day = (t: number) => new Date(t).toDateString();
  if (day(startsAt) === day(now)) return `Today ${time}`;
  if (day(startsAt) === day(now + 86_400_000)) return `Tomorrow ${time}`;
  const date = d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `${date}, ${time}`;
}
