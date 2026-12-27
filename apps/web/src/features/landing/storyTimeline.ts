// The timeline of the scroll story, as plain numbers and pure functions (no DOM), so it can be tested.
//
// Two clocks are used, both inherited from the demo:
//  - "story time" t (0 .. 22): the author's clock. Every scene, caption and colour is placed on it
//    with a data-w="in-start,in-end,out-start,out-end" window (see ScrollStory.tsx).
//  - "scroll time" n (0 .. UN): how far the reader has scrolled. WO/WN map the two, so a long scene can
//    be given more scroll distance than a short one without editing every window.

/** Story time at which the last scene ends. */
export const STORY_END = 22;

/** Story time breakpoints (WO) and the scroll time (WN) each one is reached at. Same length, both ascending. */
export const WO = [
  0, 1.0, 2.1, 4.2, 6.8, 7.7, 10.7, 12.7, 14.3, 16.0, 17.45, 18.9, 20.3, 22,
];
// 4.2 -> 6.8 held the teacher scene, now removed: it gets almost no scroll, so the reader never sees a gap.
export const WN = [
  0, 1.0, 1.88, 3.455, 3.465, 4.185, 6.435, 7.735, 8.775, 10.075, 11.175,
  12.275, 13.575, 14.675,
];
/**
 * A pause in the story clock. While the reader scrolls through it, story time stays at `at` (the empty moment
 * between "Pick your path" and the road) and scenes 06 and 07 play on their own 0..1 clock, so none of the
 * data-w windows had to move. `length` is in screens of scrolling; keep --U in story.css equal to UN.
 */
// n counts the 9 screens of PICK that come before it.
export const HOLD = { at: 7.7, n: 13.185, length: 3.5 };

/** A second pause, earlier: the three course categories play while story time waits at the courses scene. */
export const PICK = { at: 7.2, n: 3.785, length: 9 };
export const pickAt = (n: number) =>
  Math.max(0, Math.min(1, (n - PICK.n) / PICK.length));

/** Total scroll time. The pinned track is UN screens tall. */
export const UN = WN[WN.length - 1] + HOLD.length + PICK.length;

/** Scroll time -> how far through the pause (0 before it, 1 after it). */
export const holdAt = (n: number) =>
  Math.max(0, Math.min(1, (n - HOLD.n) / HOLD.length));

export type Rgb = [number, number, number];

export const smooth = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

// Walk ease: mostly linear so the walking speed stays steady (smoothstep alone peaks at 1.5x and strobes).
export const walkEase = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return 0.6 * c + 0.4 * c * c * (3 - 2 * c);
};

/** 0..1 opacity of something with window w = [fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd] at story time t. */
export function windowAt(t: number, w: readonly number[]): number {
  if (t < w[0]) return 0;
  if (t < w[1]) return smooth((t - w[0]) / (w[1] - w[0]));
  if (t <= w[2]) return 1;
  if (t < w[3]) return 1 - smooth((t - w[2]) / (w[3] - w[2]));
  return 0;
}

/** Scroll time -> story time. */
export function storyTimeAt(scroll: number): number {
  if (scroll > HOLD.n && scroll < HOLD.n + HOLD.length) return HOLD.at;
  if (scroll > PICK.n && scroll < PICK.n + PICK.length) return PICK.at;
  let n = scroll >= HOLD.n + HOLD.length ? scroll - HOLD.length : scroll;
  if (scroll >= PICK.n + PICK.length) n -= PICK.length;
  if (n <= 0) return 0;
  for (let i = 1; i < WN.length; i++) {
    if (n <= WN[i])
      return (
        WO[i - 1] +
        ((n - WN[i - 1]) / (WN[i] - WN[i - 1])) * (WO[i] - WO[i - 1])
      );
  }
  return WO[WO.length - 1] + (n - WN[WN.length - 1]);
}

/** Story time -> how far down the pinned track the reader must be (0..1). The inverse of storyTimeAt. */
export function progressAtStoryTime(t: number): number {
  const c = Math.max(0, Math.min(STORY_END, t));
  for (let i = 1; i < WO.length; i++) {
    if (c <= WO[i])
      return (
        (WN[i - 1] +
          ((c - WO[i - 1]) / (WO[i] - WO[i - 1])) * (WN[i] - WN[i - 1]) +
          (c > HOLD.at ? HOLD.length : 0) +
          (c > PICK.at ? PICK.length : 0)) /
        UN
      );
  }
  return 1;
}

const hex = (h: string): Rgb => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

type Stops = [number, Rgb][];

/** Linear blend between colour stops (sorted by time). */
export function blend(stops: Stops, t: number): Rgb {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      const k = (t - t0) / (t1 - t0 || 1);
      return c0.map((v, j) => Math.round(v + (c1[j] - v) * k)) as Rgb;
    }
  }
  return stops[stops.length - 1][1];
}

/** Page colour behind the scenes. */
export const BACKGROUND: Stops = (
  [
    [0, "#FFFDF8"],
    [0.9, "#FFFDF8"],
    [1.4, "#FAF8F3"],
    [2.0, "#FAF8F3"],
    [2.5, "#FFF9F1"],
    [4.0, "#FFF9F1"],
    [4.6, "#F7FBF8"],
    [6.5, "#F7FBF8"],
    [7.0, "#FFFDF8"],
    [7.6, "#FFFDF8"],
    [8.1, "#F7FAFB"],
    [10.4, "#F7FAFB"],
    [10.9, "#FFFDF8"],
    [STORY_END, "#FFFDF8"],
  ] as [number, string][]
).map(([t, c]) => [t, hex(c)]);

/** Accent glow colour (the orb behind Arun). */
export const GLOW: Stops = [
  [0, [8, 128, 111]],
  [2.0, [8, 128, 111]],
  [2.5, [232, 89, 12]],
  [4.0, [232, 89, 12]],
  [4.6, [8, 128, 111]],
  [20.2, [8, 128, 111]],
  [STORY_END, [8, 128, 111]],
];

/** From this story time on the stage turns dark and text white. The milky-white theme has no dark scene, so never. */
export const DARK_FROM = Infinity;

/** The small tag that sits above the scene: [from story time, text, style (0 = orange, 1 = teal)]. */
export const LABELS: [number, string, 0 | 1][] = [
  [0, "Lessons 1 and 2 are free", 0],
  [1.1, "The problem", 1],
  [6.7, "Our courses", 0],
  [7.7, "Always current", 1],
  [10.8, "How it works", 0],
  [12.7, "Day by day", 1],
  [14.3, "Our way", 0],
  [16.0, "Compare", 1],
  [17.45, "Who it is for", 0],
  [18.9, "Questions", 1],
  [20.3, "Your turn", 0],
];

/** Where the header's links (/#courses, /#how, /#faq) and the "Start free" buttons land: a story time in each scene. */
export const ANCHORS = {
  courses: 7.2,
  how: 11.1,
  faq: 19.5,
  start: 21.2,
} as const;
export type AnchorName = keyof typeof ANCHORS;

/** Links into the pause: how far through it each one lands. */
export const HOLD_ANCHORS = { visual: 0.3, team: 0.96 } as const;
export type HoldAnchorName = keyof typeof HOLD_ANCHORS;

/** How far down the pinned track (0..1) any link lands. */
export const anchorProgress = (name: AnchorName | HoldAnchorName) =>
  name === "visual" || name === "team"
    ? (HOLD.n + HOLD_ANCHORS[name] * HOLD.length) / UN
    : progressAtStoryTime(ANCHORS[name]);
