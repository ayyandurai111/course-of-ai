// When to ask the server what the leader is doing: every `everyMs`, and at once when a "changed" ping arrives.
// Two questions are never closer than `gapMs` (the server limits them), so a burst of pings becomes one question
// now and one more when the gap is over. Every question restarts the clock, so pings replace polls.
export function createAsker(ask: () => void, everyMs: number, gapMs: number) {
  let last = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let soon = false; // the running timer is already the short one, for a ping
  const run = () => {
    clearTimeout(timer);
    soon = false;
    last = Date.now();
    ask();
    timer = setTimeout(run, everyMs);
  };
  return {
    start: run,
    ping() {
      if (soon) return;
      const wait = last + gapMs - Date.now();
      if (wait <= 0) return run();
      clearTimeout(timer);
      soon = true;
      timer = setTimeout(run, wait);
    },
    stop() {
      clearTimeout(timer);
    },
  };
}
