// Where the speech bubble goes. Pure functions, so they can be tested without a browser.
import type { Quiz, Step, Visual } from "./types";

// The diagram is drawn on a 600 x 372 canvas. A box is 128 x 88. The bubble normally rides 68 below the dot; when that
// would cover another box, it tries above, then further away, and finally moves to a caption strip under the diagram
// (the bubble still follows the dot sideways).
export const CANVAS = { w: 600, h: 372 };
export const STRIP_Y = 346;
const BOX_HALF_W = 64;
const BOX_HALF_H = 44;
const BUBBLE_HALF_H = 18;
const OFFSETS = [68, -68, 96, -96];

export const bubbleWidth = (text: string) =>
  Math.min(580, text.length * 9 + 30);
export const clampX = (x: number, w: number) =>
  Math.max(w / 2 + 6, Math.min(CANVAS.w - 6 - w / 2, x));

export type Spot = {
  // x, y of the bubble at the start and at the end of the dot's trip
  from: [number, number];
  to: [number, number];
  width: number;
  /** "near" = beside the dot, "strip" = in the caption strip under the diagram */
  kind: "near" | "strip";
};

export function bubbleSpot(
  L: Pick<Visual, "N">,
  s: Pick<Step, "pk" | "bub">,
): Spot | null {
  if (!s.bub) return null;
  const A = L.N[s.pk ? s.pk[0] : s.bub[0]];
  const B = L.N[s.pk ? s.pk[1] : s.bub[0]];
  if (!A || !B) return null;
  const width = bubbleWidth(s.bub[1]);
  const boxes = Object.values(L.N);
  const hits = (x: number, y: number) =>
    boxes.some(
      (n) =>
        Math.abs(n[0] - x) < width / 2 + BOX_HALF_W - 3 &&
        Math.abs(n[1] - y) < BOX_HALF_H + BUBBLE_HALF_H - 2,
    );
  const clear = (dy: number) =>
    [0, 0.25, 0.5, 0.75, 1].every((t) => {
      const y = A[1] + (B[1] - A[1]) * t + dy;
      return (
        y >= BUBBLE_HALF_H + 4 &&
        y <= CANVAS.h - BUBBLE_HALF_H - 4 &&
        !hits(clampX(A[0] + (B[0] - A[0]) * t, width), y)
      );
    });
  const dy = OFFSETS.find(clear);
  return dy === undefined
    ? {
        from: [clampX(A[0], width), STRIP_Y],
        to: [clampX(B[0], width), STRIP_Y],
        width,
        kind: "strip",
      }
    : {
        from: [clampX(A[0], width), A[1] + dy],
        to: [clampX(B[0], width), B[1] + dy],
        width,
        kind: "near",
      };
}

// The quiz result worth saving: how many questions were right on the first try.
export function firstTryScore(
  quiz: Quiz[],
  firstPick: Record<number, number>,
): number {
  return quiz.reduce((n, q, k) => (firstPick[k] === q.ok ? n + 1 : n), 0);
}

// True once every question has been answered correctly (so the result can be saved once, at the end).
export const quizFinished = (quiz: Quiz[], solved: Set<number>) =>
  quiz.length > 0 && solved.size === quiz.length;
