// Draws one storyboard panel (Professional courses). A panel is 280 x 200. Pure functions that return SVG text, with no
// React and no browser calls, so a node script can draw the same picture (see scripts/preview-storyboards.mjs).
// The look is the hand-drawn storyboard demo: a person at a desk, a screen, speech and thought bubbles.
// Only erasable TypeScript here (types, no enums), because node runs this file directly.
import type { Panel } from "./types";

export const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// A stable number from text, so the same lesson always gets the same faces, colours and wobble.
export const hash = (s: string) =>
  [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// Text that is too long is cut at a word with an ellipsis. The generator keeps text short, so this is a safety net.
const clip = (s: string, n: number) => {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > n * 0.5 ? cut.lastIndexOf(" ") : cut.length)}…`;
};

const SHIRTS = ["pur", "yel", "blue", "org", "acc2"] as const;
const HAIR = ["var(--ink)", "#7a4b2a", "#b5651d", "#4a3426", "#8a8d9f"];
const SKIN = ["#fde4d0", "#f1c9a5", "#d9a074", "#b9794e", "#8d5a3b"];

const lines = (arr: string[], x: number, y: number, cls = "t", lh = 16) =>
  arr
    .map(
      (l, k) =>
        `<text class="${cls}" x="${x}" y="${y + k * lh}">${esc(l)}</text>`,
    )
    .join("");

const speech = (
  x: number,
  y: number,
  w: number,
  txt: string[],
  tail: [number, number],
  cls = "",
) => {
  const h = txt.length * 16 + 14;
  const [tx, ty] = tail;
  return `<g class="pop"><path class="f" fill="#fff" d="M${x + 8},${y} H${x + w - 8} Q${x + w},${y} ${x + w},${y + 8} V${y + h - 8} Q${x + w},${y + h} ${x + w - 8},${y + h} H${x + 24} L${tx},${ty} L${x + 14},${y + h} H${x + 8} Q${x},${y + h} ${x},${y + h - 8} V${y + 8} Q${x},${y} ${x + 8},${y} Z"/>${lines(txt, x + 10, y + 19, `t ${cls}`)}</g>`;
};

const thought = (
  x: number,
  y: number,
  w: number,
  txt: string[],
  dots: [number, number, number, number],
) => {
  const h = txt.length * 16 + 14;
  const widest = Math.max(...txt.map((t) => t.length));
  return `<g class="pop"><rect class="f" fill="#fff" x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/>${lines(txt, x + w / 2 - widest * 3.4, y + 19)}<circle class="f" fill="#fff" cx="${dots[0]}" cy="${dots[1]}" r="5"/><circle class="f" fill="#fff" cx="${dots[2]}" cy="${dots[3]}" r="3"/></g>`;
};

const person = (
  x: number,
  y: number,
  shirt: string,
  hair: string,
  skin: string,
  mood: Panel["mood"],
  flip = 1,
) => {
  const m = {
    smile: `M${x - 5} ${y - 57} Q${x} ${y - 52} ${x + 5} ${y - 57}`,
    flat: `M${x - 4} ${y - 55} H${x + 4}`,
    worry: `M${x - 5} ${y - 53} Q${x} ${y - 58} ${x + 5} ${y - 53}`,
  }[mood];
  return `<g>
 <path class="f d" pathLength="1" fill="var(--${shirt})" d="M${x - 20} ${y} Q${x - 20} ${y - 34} ${x - 12} ${y - 40} H${x + 12} Q${x + 20} ${y - 34} ${x + 20} ${y} Z"/>
 <circle class="f" fill="${skin}" cx="${x}" cy="${y - 60}" r="15"/>
 <path class="f d" pathLength="1" fill="${hair}" d="M${x - 16} ${y - 62} Q${x - 14} ${y - 80} ${x} ${y - 78} Q${x + 16} ${y - 80} ${x + 16} ${y - 62} Q${x + 6} ${y - 70} ${x - 16} ${y - 62} Z"/>
 <circle cx="${x + flip * 4}" cy="${y - 63}" r="1.6" fill="var(--ink)"/><circle cx="${x + flip * 11}" cy="${y - 63}" r="1.6" fill="var(--ink)"/>
 <path class="s d" pathLength="1" d="${m}" transform="translate(${flip * 5} 0)"/></g>`;
};

const desk = `<path class="s d" pathLength="1" d="M4 142 H276"/><path class="s d" pathLength="1" d="M20 142 V190 M258 142 V190"/>`;

const monitor = (x: number, y: number, w: number, h: number, inner: string) =>
  `<g><rect class="f" fill="#fff" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><path class="s d" pathLength="1" d="M${x + w / 2 - 14} ${y + h + 10} H${x + w / 2 + 14} M${x + w / 2} ${y + h} V${y + h + 10}"/>${inner}</g>`;

// The screen's labels, one per line; a label listed in `bad` is drawn red, the others plain.
const labels = (
  p: Panel,
  x: number,
  y: number,
  lh: number,
  max: number,
  numbered = false,
  rows = 3,
) =>
  p.screen.l
    .slice(0, rows)
    .map((l, k) => {
      const red = p.screen.bad?.includes(k);
      const text = clip(l, max - (numbered ? 3 : 0));
      return `<text class="t sm${red ? " r" : ""}" x="${x}" y="${y + k * lh}">${numbered ? `${k + 1}  ` : ""}${esc(text)}</text>`;
    })
    .join("");

// Panel 1: a worry. A person thinks, a friend speaks, a small screen shows the topic.
const first = (p: Panel, c: Look) =>
  desk +
  person(58, 142, c.a, c.hairA, c.skinA, "flat") +
  monitor(
    108,
    70,
    100,
    64,
    `<text class="t sm g" x="116" y="90">${esc(clip(p.screen.h, 15))}</text>` +
      labels(p, 116, 108, 16, 15, false, 2),
  ) +
  (p.think ? thought(8, 8, 112, p.think, [70, 50, 76, 58]) : "") +
  person(246, 142, c.b, c.hairB, c.skinB, "worry", -1) +
  speech(138, 6, 134, p.say, [240, 70], "r");

// Panel 2: the list. A person smiles at a numbered screen.
const second = (p: Panel, c: Look) =>
  desk +
  person(58, 142, c.a, c.hairA, c.skinA, p.mood) +
  monitor(
    108,
    56,
    150,
    78,
    `<text class="t" x="118" y="78">${esc(clip(p.screen.h, 20))}</text><path class="s d" pathLength="1" d="M118 86 H248"/>` +
      labels(p, 118, 104, 16, 24, true, 2),
  ) +
  speech(6, 8, 118, p.say, [48, 72]);

// Panel 3: the decision. A sticky card with a tick list, and a speech bubble.
const third = (p: Panel, c: Look) =>
  desk +
  person(58, 142, c.a, c.hairA, c.skinA, p.mood) +
  monitor(
    104,
    46,
    162,
    88,
    `<rect class="f" fill="var(--yel)" x="114" y="56" width="142" height="68" rx="6"/><text class="t sm" x="122" y="74">${esc(clip(p.screen.h, 21))}</text>` +
      p.screen.l
        .slice(0, 3)
        .map((l, k) => {
          const red = p.screen.bad?.includes(k);
          return `<rect class="f" fill="${red ? "#fff" : "var(--accent)"}" x="122" y="${83 + k * 14}" width="9" height="9" rx="2"/>${red ? "" : `<path class="s w" d="M124 ${87.5 + k * 14} l2 2.2 l3.5 -4"/>`}<text class="t sm${red ? " r" : ""}" x="137" y="${91.5 + k * 14}">${esc(clip(l, 18))}</text>`;
        })
        .join(""),
  ) +
  speech(4, 10, 86, p.say, [44, 78]);

// Panel 4: the catch. A worried person, a screen with a flagged line, a warning tag.
const fourth = (p: Panel, c: Look) =>
  desk +
  person(58, 142, c.a, c.hairA, c.skinA, "worry") +
  monitor(
    104,
    62,
    120,
    72,
    `<text class="t sm" x="114" y="82">${esc(clip(p.screen.h, 19))}</text>` +
      labels(p, 114, 100, 16, 19, true),
  ) +
  (p.tag
    ? `<g class="pop"><path class="f" fill="var(--org)" d="M251 36 L274 76 H228 Z"/><path class="s r" d="M251 49 V62 M251 68 V69"/>${lines(p.tag, 252, 96, "t sm r mid", 14)}</g>`
    : "") +
  `<circle class="f" fill="#fff" cx="30" cy="40" r="17"/><path class="s" d="M30 40 V28 M30 40 L38 44"/>` +
  speech(52, 6, 100, p.say, [66, 70]);

type Look = {
  a: string;
  b: string;
  hairA: string;
  hairB: string;
  skinA: string;
  skinB: string;
};

// The faces are the same in all four panels of a lesson, so the story keeps its people.
const look = (seed: string): Look => {
  const h = hash(seed);
  return {
    a: SHIRTS[h % SHIRTS.length]!,
    b:
      SHIRTS[(h >>> 3) % SHIRTS.length] === SHIRTS[h % SHIRTS.length]
        ? "yel"
        : SHIRTS[(h >>> 3) % SHIRTS.length]!,
    hairA: HAIR[(h >>> 5) % HAIR.length]!,
    hairB: HAIR[(h >>> 8) % HAIR.length]!,
    skinA: SKIN[(h >>> 11) % SKIN.length]!,
    skinB: SKIN[(h >>> 14) % SKIN.length]!,
  };
};

const SCENES = [first, second, third, fourth];

/** The inside of the panel's <svg viewBox="0 0 280 200">. `step` counts from 0, `seed` is the lesson (for the faces). */
export function panelArt(p: Panel, step: number, seed: string): string {
  return SCENES[step % SCENES.length]!(p, look(seed));
}

// The hand-drawn frame: two slightly crooked outlines, wobbling the same way every time for the same `id`.
const jt = (id: string, k: number, m: number) =>
  ((hash(id + k) % 100) / 100 - 0.5) * m;
export function roughFrame(id: string): string {
  const path = (s: string) => {
    const q = (k: number) => jt(id + s, k, 1.6);
    return `M${2 + q(1)},${2 + q(2)} L50,${1 + q(3)} L${98 + q(4)},${2 + q(5)} L${99 + q(6)},50 L${98 + q(7)},${98 + q(8)} L50,${99 + q(9)} L${2 + q(10)},${98 + q(11)} L${1 + q(12)},50 Z`;
  };
  return `<svg class="rough" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path("a")}"/><path d="${path("b")}"/></svg>`;
}

/** Slight tilts of the panel, its tape and its caption, one set per step, as in the demo. */
export const TILTS = [
  { r: "-1.2deg", t: "-3deg", cr: "1deg" },
  { r: "1.2deg", t: "4deg", cr: "-1deg" },
  { r: "-1deg", t: "-4deg", cr: "1.2deg" },
  { r: "1.3deg", t: "3deg", cr: "-1.2deg" },
];
