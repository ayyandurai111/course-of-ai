// The shape of a visual lesson (courses/<id>/lesson-NN/visual.json, checked by scripts/lib/visual.mjs before upload).
// The picture of one step in the machine-learning category (see MlStage.tsx). Every text is plain text; numbers are data.
export type MlColour = "good" | "bad" | "pred" | "act";
export type Viz =
  | { k: "flow"; items: string[] }
  | {
      k: "scatter";
      xl: string; // x axis label
      yl: string; // y axis label
      x: [number, number]; // x range
      y: [number, number]; // y range
      pts: [number, number][]; // data the model learned from
      test?: [number, number][]; // new data the model has not seen
      lines?: {
        p: [number, number][];
        c: MlColour;
        dash?: boolean;
        from?: [number, number][];
      }[]; // `from`: same length, the line moves from it to `p`
      bars?: { p: [number, number, number][]; c: MlColour }; // [x, y1, y2]: a vertical error bar
      note?: string;
    }
  | {
      k: "bars";
      rows: { l: string; v: { n: string; v: number; c: MlColour }[] }[];
    }
  | {
      k: "table";
      tables: {
        title: string;
        cols: string[];
        rows: string[][];
        foot?: string;
      }[];
    }
  | {
      k: "cards";
      items: { h: string; l: string[]; a: string; c: "yel" | "blue" | "org" }[];
    }
  | { k: "formula"; rows: { lhs: string; rhs: string; note?: string }[] }
  | { k: "symbols"; items: { s: string; n: string; r?: string; d: string }[] };
export type Step = {
  viz?: Viz; // machine-learning lessons: the picture drawn for this step (when every step has one, it replaces the box diagram)
  t: string; // title
  p: string; // one sentence
  on: string[]; // boxes that light up
  ed: string[]; // line that lights up
  pk?: [string, string]; // the dot goes from the first box to the second
  bub?: [string, string, string?]; // [box, text, "good" | "bad" | ""]
  m: [string, string, string]; // the three meter values
  src: string; // where in lesson.md this step comes from (checked at upload, not shown)
  d?: string; // optional longer explanation of this step, shown under "In detail"
  dsrc?: string[]; // exact quotes from lesson.md that support `d` (checked at upload, not shown)
  deep?: Section[]; // "Go deeper" for THIS step: the full detail of the step, taken from the lesson text
  sb?: Panel; // Professional courses: the storyboard panel drawn for this step (made from `deep`, see scripts/gen-storyboards.mjs)
};
// The sticky-note sketch that replaces the 3D diagram for a Professional lesson (see sketch.ts). It reuses the lesson's
// title, steps and meters; this holds only what the sketch itself needs.
export type SketchTpl =
  | "stairs"
  | "belt"
  | "gate"
  | "tree"
  | "funnel"
  | "cycle"
  | "check"
  | "kit"
  | "pile"
  | "hub"
  | "road"
  | "versus"
  | "pyramid"
  | "matrix"
  | "arc"
  | "spine";
export type Sketch = {
  tpl: SketchTpl; // the layout of this lesson's picture
  auto?: boolean; // made by scripts/derive-sketches.mjs from the lesson's diagram data (a hand-made sketch has no mark)
  N: [string, string, string][]; // the 4 notes: title, colour (yel, blue, org, pur, acc2), small text
  E: [number, number][]; // arrows between notes, by note number
  S: {
    on: number[]; // notes that light up at this step
    pk: [number, number] | null; // the arrow that moves at this step
    tag: [number, string, string] | null; // speech tag: note number, text, "" | "bad" | "good"
  }[];
};
// One comic panel of the storyboard that replaces the 3D diagram in the Professional category.
// Everything shown comes from the step's "Go deeper" text, so the picture and the reading agree.
export type Panel = {
  c: "blue" | "yel" | "org" | "acc2"; // colour of the sticky-note caption
  cap: string; // the sticky-note caption (a sentence from "Go deeper")
  mood: "smile" | "flat" | "worry"; // how the person in the panel feels
  say: string[]; // speech bubble, 1 or 2 short lines
  think?: string[]; // thought bubble, 1 or 2 short lines (first panel)
  screen: { h: string; l: string[]; bad?: number[] }; // the screen: a heading and up to 3 short labels; `bad` = labels drawn in red
  tag?: string[]; // warning tag, 1 or 2 short lines (last panel)
};
// Optional extra reading under the diagram. Every `src` quote must appear in lesson.md (checked at upload).
export type Term = { w: string; d: string; src: string };
export type Section = {
  h: string;
  p?: string;
  li?: string[];
  ordered?: boolean;
  code?: string; // optional short, self-contained example (code or a message), shown in a box under the text
  after?: string; // optional sentence after the example, e.g. what it prints or why it matters
  src?: string[]; // optional quotes from lesson.md; when present every quote must really be in lesson.md
};
export type Quiz = { q: string; o: string[]; ok: number; why: string };
export type Visual = {
  t: string;
  sub: string;
  min: number;
  learn: [string, string, string];
  ml: [string, string, string];
  N: Record<string, [number, number, string, string, string]>; // x, y, icon, label, colour
  E: Record<string, [string, string]>;
  S: Step[];
  sk?: Sketch; // Professional lessons with a sticky-note sketch (it wins over the storyboard `sb`)
  Q: Quiz[];
  terms?: Term[]; // key terms of the lesson
  more?: Section[]; // older lessons: one "Go deeper" for the whole lesson (a step's own `deep` is preferred)
};

export type LessonRow = {
  number: number;
  title: string;
  hasVisual: boolean;
  state: "done" | "current" | "locked";
  open: boolean;
  reason: "paid" | "locked" | null;
  result: { score: number; total: number } | null;
};
