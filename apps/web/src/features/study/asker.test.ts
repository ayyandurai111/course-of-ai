import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAsker } from "./asker";

describe("createAsker", () => {
  let ask: ReturnType<typeof vi.fn<() => void>>;
  let a: ReturnType<typeof createAsker>;
  beforeEach(() => {
    vi.useFakeTimers();
    ask = vi.fn<() => void>();
    a = createAsker(ask, 5_000, 2_000);
    a.start();
  });
  afterEach(() => {
    a.stop();
    vi.useRealTimers();
  });

  it("asks at once, then every 5 seconds", () => {
    expect(ask).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(10_000);
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it("asks at once on a ping", () => {
    vi.advanceTimersByTime(3_000);
    a.ping();
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("turns a burst of pings into one later question", () => {
    vi.advanceTimersByTime(500);
    for (let i = 0; i < 20; i++) a.ping();
    expect(ask).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1_500);
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("stays within 30 a minute however many pings arrive", () => {
    for (let i = 0; i < 600; i++) {
      vi.advanceTimersByTime(100);
      a.ping();
    }
    expect(ask.mock.calls.length).toBeLessThanOrEqual(31);
  });

  it("stops", () => {
    a.stop();
    vi.advanceTimersByTime(20_000);
    expect(ask).toHaveBeenCalledTimes(1);
  });
});
