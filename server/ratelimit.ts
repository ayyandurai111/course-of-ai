// A small per-isolate rate limiter. It remembers recent hits in memory, so it is a brake against a script
// hammering one isolate, not a global counter. (Restored from the built copy; behaviour is unchanged.)
const hits = new Map<string, number[]>();
let lastSweep = 0;

/** Counts this call and answers true when `key` has already had `limit` calls in the last `windowMs`. */
export function tooMany(
  key: string,
  limit: number,
  windowMs = 60_000,
  now = Date.now(),
): boolean {
  // Once a window, forget keys that have gone quiet, so the map cannot grow for ever.
  if (now - lastSweep > windowMs) {
    lastSweep = now;
    for (const [k, times] of hits)
      if (times.length === 0 || now - times[times.length - 1]! > windowMs)
        hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

// Strikes: some things must not be counted just for being asked (a token that turns out to be fine costs the
// sign-in a lookup, and thousands of honest requests do that a minute). `isLimited` only looks; `record` adds one
// strike, so only the requests that FAILED count towards the limit.
export function isLimited(
  key: string,
  limit: number,
  windowMs = 60_000,
  now = Date.now(),
): boolean {
  return (
    (hits.get(key) ?? []).filter((t) => now - t < windowMs).length >= limit
  );
}

export function record(key: string, windowMs = 60_000, now = Date.now()): void {
  // A flood from many addresses must not fill the memory: drop the oldest keys past a ceiling.
  if (hits.size > 50_000) {
    let n = 0;
    for (const k of hits.keys()) {
      hits.delete(k);
      if (++n >= 10_000) break;
    }
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
}
