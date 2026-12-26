// Draws the storyboard of every PROFESSIONAL lesson: adds `sb` (one comic panel) to each step of visual.json.
//
//   node scripts/gen-storyboards.mjs            write the panels into courses/<professional course>/lesson-*/visual.json
//   node scripts/gen-storyboards.mjs --check    change nothing; fail if a file is out of date (for CI)
//
// Every word on a panel is taken from the step's "Go deeper" text (`deep`): the sticky-note caption is a sentence of it,
// the screen shows its short labels ("Plant a trap", "Common mistake"...), the bubbles use the step title and a label.
// So the picture and the reading cannot disagree. Run it again after the "Go deeper" text changes.
// To tell a story by hand, put the panels in OVERRIDES below (the demo lesson does): they win over the generated ones.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const COURSES = "courses";
const CHECK = process.argv.includes("--check");

const COLOURS = ["blue", "yel", "org", "acc2"];
const MOODS = ["flat", "smile", "flat", "worry"];
// How many letters fit in each bubble of the four panel layouts (see storyboardArt.ts).
const SAY_MAX = [17, 14, 11, 14];
const THINK_MAX = 14;
const SCREEN_H_MAX = [15, 20, 21, 19];
const LABEL_MAX = [15, 22, 18, 19];
const CAP_MAX = 120;
const ROWS = [2, 2, 3, 3]; // labels that fit on the screen of each of the four panels
const BAD =
  /mistake|trap|wrong|risk|never|off-limits|injection|fatigue|fail|danger|leak|bias|invent|guess|stuck|miss/i;

const clean = (s) => String(s).replace(/[*`]/g, "").replace(/\s+/g, " ").trim();
const sentences = (t) =>
  clean(t)
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/)
    .filter(Boolean);

// "Plant a trap. In your test mailbox..." -> { label: "Plant a trap", text: the whole item, body: the rest }
// Only a label that ends with a full stop counts ("Variation: card statement." is a sentence, not a label).
function parse(item) {
  const text = clean(item);
  const m = /^([^.!?:]{3,34}?)\.\s+(.+)$/.exec(text);
  if (!m || m[1].split(" ").length > 5) return { label: "", text, body: text };
  return {
    label: m[1].replace(/\s*\([^)]*\)\s*/g, " ").trim(),
    text,
    body: m[2],
  };
}

// Wrap text into at most two lines of `max` letters, cutting only between words. Returns [] when it cannot fit.
function wrap(text, max) {
  const words = clean(text).split(" ");
  const out = [""];
  for (const w of words) {
    const cur = out[out.length - 1];
    if (!cur) out[out.length - 1] = w;
    else if ((cur + " " + w).length <= max) out[out.length - 1] = cur + " " + w;
    else out.push(w);
  }
  if (out.length > 2 || out.some((l) => l.length > max)) return [];
  return out;
}

// Shorten a title to `max` letters, cutting only between words.
function short(text, max) {
  const t = clean(text).replace(/[.:!?]+$/, "");
  if (t.length <= max) return t;
  let out = "";
  for (const w of t.split(" ")) {
    if ((out + " " + w).trim().length > max) break;
    out = (out + " " + w).trim();
  }
  return out || t.slice(0, max);
}

// A sentence that can be shown whole: capital letter, a full stop, no list-like opening ("Task: ...").
const whole = (s, lo, hi) =>
  s.length >= lo &&
  s.length <= hi &&
  /^[A-Z"“]/.test(s) &&
  /[.!?"”]$/.test(s) &&
  !/^[^ ]{1,12}: /.test(s) &&
  (s.match(/["“”]/g) ?? []).length % 2 === 0; // no half-open quotation

// Whole sentences of a text, label sentence removed.
const body = (x) => sentences(x.body);

// The sticky note: up to two whole sentences that fit.
function note(x, pre = "") {
  let out = "";
  for (const s of body(x)
    .filter((t) => whole(t, 12, CAP_MAX))
    .slice(0, 2)) {
    const next = out ? `${out} ${s}` : pre + s;
    if (next.length > CAP_MAX) break;
    out = next;
  }
  return out;
}

function itemsOf(step, heading) {
  const sec = (step.deep ?? []).find((m) => m.h === heading);
  return (sec?.li ?? []).map(parse);
}

function panelFor(step, k) {
  const q = k % 4;
  const story = (step.deep ?? []).find((m) => m.h === "The story");
  const more = itemsOf(step, "More detail");
  const deep = itemsOf(step, "Deep dive");
  const all = [...deep, ...more];

  // --- the sticky note: a sentence of "Go deeper" ---
  const mistake = all.find((x) => /mistake/i.test(x.label));
  const example = all.find((x) => /example|method/i.test(x.label));
  const order = [
    [story && { body: story.p }, deep[0], more[0], example],
    [deep[0], more[0], example, mistake],
    [deep[deep.length - 1], more[more.length - 1], deep[0], example],
    [mistake, deep[deep.length - 1], more[0], example],
  ][q].filter(Boolean);
  let cap = "";
  for (const c of order)
    if ((cap = note(c, /mistake/i.test(c.label) ? "Common mistake: " : "")))
      break;
  if (!cap) for (const c of all) if ((cap = note(c))) break;
  if (!cap)
    cap =
      sentences(step.p)
        .filter((t) => whole(t, 12, CAP_MAX))
        .slice(-1)[0] ?? step.t;

  // --- the screen: the short labels of the step's list items, shown whole ---
  const fits = (l) => l.length <= LABEL_MAX[q];
  const uniq = [];
  for (const x of all) {
    if (!x.label || !fits(x.label)) continue;
    if (!uniq.some((u) => u.l.toLowerCase() === x.label.toLowerCase()))
      uniq.push({ l: x.label, bad: BAD.test(x.label) });
  }
  const picks = uniq.slice(0, ROWS[q]);
  // A screen with one label looks empty: add the section headings of "Go deeper" that this step has.
  for (const m of step.deep ?? []) {
    if (picks.length >= 2) break;
    if (m.h !== "More detail" && fits(m.h) && !picks.some((u) => u.l === m.h))
      picks.push({ l: m.h, bad: false });
  }

  // --- the bubbles: short whole sentences of the step and its "Go deeper" text, never the caption again ---
  const title = clean(step.t).replace(/[.:!?]+$/, "");
  const pool = [
    ...sentences(step.p).slice(1),
    ...all.flatMap((x) => body(x)),
    ...(story ? sentences(story.p) : []),
  ]
    .map((t) => t.replace(/[.]+$/, ""))
    .filter((t) => whole(t, 6, 60) && !cap.includes(t));
  const said = pool.find((t) => wrap(t, SAY_MAX[q]).length);
  const say = wrap(said ?? title, SAY_MAX[q]).length
    ? wrap(said ?? title, SAY_MAX[q])
    : [short(title, SAY_MAX[q])];
  const p = {
    c: COLOURS[q],
    cap,
    mood: MOODS[q],
    say,
    screen: { h: short(title, SCREEN_H_MAX[q]), l: picks.map((x) => x.l) },
  };
  const bad = picks.flatMap((x, n) => (x.bad ? [n] : []));
  if (bad.length) p.screen.bad = bad;
  if (q === 0) {
    const t = pool.find((x) => x !== said && wrap(x, THINK_MAX).length);
    p.think = wrap(t ?? `${title}?`, THINK_MAX).length
      ? wrap(t ?? `${title}?`, THINK_MAX)
      : [short(`${title}?`, THINK_MAX)];
  }
  if (q === 3) {
    const w = picks.find((x) => x.bad) ?? picks[picks.length - 1];
    const t = w && wrap(w.l, 10);
    if (t?.length) p.tag = t;
  }
  return p;
}

// Panels written by hand (they win over the generated ones). Key: "<course>/<lesson folder>".
// The demo lesson: Rekha plans a safe trial of an email and calendar agent.
const OVERRIDES = {
  "ai-agents-automation-for-office-work/lesson-14-agent-watching-email-and-calendar":
    [
      {
        cap: "Tempted by her real inbox, Rekha listens to a friend and picks a test account.",
        say: ["It reads what", "others write!"],
        think: ["Connect my", "real inbox?"],
        screen: {
          h: "Test account",
          l: ["real inbox?", "made-up mail"],
          bad: [0],
        },
      },
      {
        cap: "Read first: a morning brief or a summary. Drafting later. Sending last.",
        say: ["Brief first.", "Drafts later."],
        screen: { h: "Morning brief", l: ["Sync moved", "Invoice reply"] },
      },
      {
        cap: "The agent asks before important actions like sending an email. Mostly, not always.",
        say: ["It asks", "first!"],
        screen: { h: "Send this reply?", l: ["Allow once", "Ask me first"] },
      },
      {
        cap: "It checks at set intervals and can miss something urgent. So test with messy, tricky mail.",
        say: ["Hmm, it can", "be wrong."],
        screen: {
          h: "Today's brief",
          l: ["Sync moved", "Shipment", "no urgent?"],
          bad: [2],
        },
        tag: ["came after", "the check"],
      },
    ],
};

let changed = 0;
let panels = 0;
for (const course of readdirSync(COURSES)) {
  const cj = join(COURSES, course, "course.json");
  if (!existsSync(cj)) continue;
  if (JSON.parse(readFileSync(cj, "utf8")).category !== "professional")
    continue;
  for (const lesson of readdirSync(join(COURSES, course)).sort()) {
    const file = join(COURSES, course, lesson, "visual.json");
    if (!existsSync(file)) continue;
    const raw = readFileSync(file, "utf8");
    const v = JSON.parse(raw);
    if (v.sk) continue; // this lesson shows a sticky-note sketch (scripts/import-sketches.mjs), not a storyboard
    const by = OVERRIDES[`${course}/${lesson}`];
    v.S.forEach((step, k) => {
      const p = panelFor(step, k);
      if (by?.[k]) Object.assign(p, by[k]);
      step.sb = p;
      panels++;
    });
    const text = JSON.stringify(v, null, 1); // the same layout as the files already have
    if (text !== raw) {
      changed++;
      if (!CHECK) writeFileSync(file, text);
    }
  }
}
console.log(
  `${panels} panels, ${changed} lesson file${changed === 1 ? "" : "s"} ${CHECK ? "out of date" : "written"}.`,
);
if (CHECK && changed) process.exit(1);
