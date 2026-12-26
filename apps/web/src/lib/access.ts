// How the Account page words the time left on a plan. Pure code, so it is unit tested.
// The server decides everything (end date, days left, expired or not, from ITS clock); this only words it.

// "5 months left", "12 days left", "1 day left", "ends today"
export function timeLeft(days: number): string {
  if (days <= 0) return "ends today";
  if (days === 1) return "1 day left";
  if (days >= 60) return `${Math.floor(days / 30)} months left`;
  return `${days} days left`;
}
