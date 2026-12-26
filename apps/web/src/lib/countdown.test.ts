import { describe, expect, it } from "vitest";
import { JOIN_EARLY_MS, clock, phaseOf } from "./countdown";

describe("countdown clock", () => {
  it("shows minutes and seconds, then hours, then days", () => {
    expect(clock(0)).toBe("00:00");
    expect(clock(65_000)).toBe("01:05");
    expect(clock(3_661_000)).toBe("01:01:01");
    expect(clock(90_061_000)).toBe("1d 01:01:01");
  });
  it("never goes below zero", () => {
    expect(clock(-5000)).toBe("00:00");
  });
});

describe("meeting phase", () => {
  const start = 1_000_000_000;
  it("is later, soon, then live", () => {
    expect(phaseOf(start, start - JOIN_EARLY_MS - 1)).toBe("later");
    expect(phaseOf(start, start - JOIN_EARLY_MS)).toBe("soon");
    expect(phaseOf(start, start - 1)).toBe("soon");
    expect(phaseOf(start, start)).toBe("live");
    expect(phaseOf(start, start + 60_000)).toBe("live");
  });
});
