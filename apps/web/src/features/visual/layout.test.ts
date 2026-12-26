import { describe, expect, it } from "vitest";
import {
  bubbleSpot,
  clampX,
  firstTryScore,
  quizFinished,
  STRIP_Y,
} from "./layout";
import type { Quiz } from "./types";

const N = (pairs: Record<string, [number, number]>) =>
  Object.fromEntries(
    Object.entries(pairs).map(([k, [x, y]]) => [k, [x, y, "q", k, "blue"]]),
  ) as never;

describe("bubbleSpot", () => {
  it("has no bubble when the step has none", () => {
    expect(bubbleSpot({ N: N({ a: [100, 100] }) }, {})).toBeNull();
  });
  it("rides below the dot when there is room", () => {
    const s = bubbleSpot(
      { N: N({ a: [100, 60], b: [400, 60] }) },
      { pk: ["a", "b"], bub: ["b", "hello"] },
    )!;
    expect(s.kind).toBe("near");
    expect(s.from[1]).toBe(60 + 68);
    expect(s.to[1]).toBe(60 + 68);
  });
  it("goes above when below is covered by another box", () => {
    const L = { N: N({ a: [300, 200], below: [300, 270] }) };
    const s = bubbleSpot(L, { pk: ["a", "a"], bub: ["a", "hi"] })!;
    expect(s.kind).toBe("near");
    expect(s.from[1]).toBe(200 - 68);
  });
  it("falls back to the caption strip when every place is covered", () => {
    const L = {
      N: N({
        a: [80, 60],
        b: [80, 150],
        c: [260, 60],
        d: [260, 150],
        e: [440, 60],
        f: [440, 150],
        g: [80, 240],
        h: [260, 240],
        i: [440, 240],
      }),
    };
    const s = bubbleSpot(L, {
      pk: ["e", "e"],
      bub: ["e", "a long bubble about something"],
    })!;
    expect(s.kind).toBe("strip");
    expect(s.from[1]).toBe(STRIP_Y);
    expect(s.to[1]).toBe(STRIP_Y);
  });
  it("never lets the bubble leave the canvas sideways", () => {
    const w = 580;
    expect(clampX(0, w)).toBe(w / 2 + 6);
    expect(clampX(9999, w)).toBe(600 - 6 - w / 2);
  });
});

describe("quiz scoring", () => {
  const quiz: Quiz[] = [
    { q: "1", o: ["a", "b"], ok: 0, why: "" },
    { q: "2", o: ["a", "b"], ok: 1, why: "" },
  ];
  it("counts only the answers that were right on the first try", () => {
    expect(firstTryScore(quiz, { 0: 0, 1: 0 })).toBe(1);
    expect(firstTryScore(quiz, { 0: 0, 1: 1 })).toBe(2);
    expect(firstTryScore(quiz, {})).toBe(0);
  });
  it("is finished only when every question is solved", () => {
    expect(quizFinished(quiz, new Set([0]))).toBe(false);
    expect(quizFinished(quiz, new Set([0, 1]))).toBe(true);
    expect(quizFinished([], new Set())).toBe(false);
  });
});
