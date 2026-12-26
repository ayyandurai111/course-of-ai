import { describe, expect, it } from "vitest";
import {
  ANCHORS,
  HOLD,
  anchorProgress,
  holdAt,
  STORY_END,
  UN,
  WN,
  WO,
  progressAtStoryTime,
  storyTimeAt,
  windowAt,
} from "./storyTimeline";

describe("story timeline", () => {
  it("has matching, ascending breakpoints", () => {
    expect(WO.length).toBe(WN.length);
    for (let i = 1; i < WO.length; i++) {
      expect(WO[i]).toBeGreaterThan(WO[i - 1]);
      expect(WN[i]).toBeGreaterThan(WN[i - 1]);
    }
  });
  it("maps story time to scroll and back", () => {
    for (const t of [0, 0.5, 2.3, 7.2, 11.1, 19.5, 21.2, STORY_END]) {
      expect(storyTimeAt(progressAtStoryTime(t) * UN)).toBeCloseTo(t, 6);
    }
  });
  it("puts every anchor inside the track, in order", () => {
    const p = Object.values(ANCHORS).map(progressAtStoryTime);
    for (const v of p) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThan(1);
    }
    expect([...p].sort((a, b) => a - b)).toEqual(p);
  });
  it("fades a window in, holds, and out", () => {
    const w = [1, 2, 3, 4];
    expect(windowAt(0.5, w)).toBe(0);
    expect(windowAt(2.5, w)).toBe(1);
    expect(windowAt(3.5, w)).toBeCloseTo(0.5, 6);
    expect(windowAt(5, w)).toBe(0);
  });
});

describe("the pause for scenes 06 and 07", () => {
  it("holds story time still and runs its own 0..1 clock", () => {
    for (const k of [0.1, 0.5, 0.9]) {
      const n = HOLD.n + k * HOLD.length;
      expect(storyTimeAt(n)).toBe(HOLD.at);
      expect(holdAt(n)).toBeCloseTo(k, 6);
    }
    expect(holdAt(0)).toBe(0);
    expect(holdAt(UN)).toBe(1);
  });
  it("starts where story time reaches HOLD.at, so nothing jumps", () => {
    expect(storyTimeAt(HOLD.n)).toBeCloseTo(HOLD.at, 6);
    expect(storyTimeAt(HOLD.n + HOLD.length)).toBeCloseTo(HOLD.at, 6);
  });
  it("keeps the new links between the courses and the how-it-works link", () => {
    expect(anchorProgress("visual")).toBeGreaterThan(anchorProgress("courses"));
    expect(anchorProgress("team")).toBeLessThan(anchorProgress("how"));
  });
});
