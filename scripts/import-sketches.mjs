// Adds the sticky-note sketch (`sk`) to Professional lessons, from the "sticky-note lesson diagrams" page.
//
//   node scripts/import-sketches.mjs <page.html>          write `sk` into the lessons' visual.json
//   node scripts/import-sketches.mjs <page.html> --check  change nothing; fail if a file is out of date
//   add  --course <course folder>  when lesson titles repeat in several courses
//
// The page holds one entry per lesson (layout, 4 notes, arrows, what lights up at each step). A lesson is found by its
// title. Its own steps, meters and "Go deeper" text stay as they are: the sketch only adds the picture. A lesson that has
// `sk` shows the sketch; it loses its storyboard panels (`sb`). Lessons the page does not list keep the storyboard.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const [page, ...flags] = process.argv.slice(2);
if (!page) {
  console.error(
    "usage: node scripts/import-sketches.mjs <page.html> [--check]",
  );
  process.exit(2);
}
const CHECK = flags.includes("--check");
// Several courses can share a lesson title (for example "Skills: Save a Way of Working"); --course picks the course.
const ONLY = flags.includes("--course")
  ? flags[flags.indexOf("--course") + 1]
  : null;
const html = readFileSync(page, "utf8");
const start = html.indexOf("const L=") + "const L=".length;
const end = html.indexOf(";\nconst TP=", start);
if (start < 8 || end < 0)
  throw new Error("this page has no lesson list (const L=[...])");
const entries = JSON.parse(html.slice(start, end));

const COURSES = "courses";
const files = [];
for (const course of readdirSync(COURSES)) {
  if (ONLY && course !== ONLY) continue;
  const cj = join(COURSES, course, "course.json");
  if (
    !existsSync(cj) ||
    JSON.parse(readFileSync(cj, "utf8")).category !== "professional"
  )
    continue;
  for (const lesson of readdirSync(join(COURSES, course)).sort()) {
    const f = join(COURSES, course, lesson, "visual.json");
    if (existsSync(f)) files.push(f);
  }
}
const byTitle = new Map();
for (const f of files) {
  const t = JSON.parse(readFileSync(f, "utf8")).t;
  byTitle.set(t, [...(byTitle.get(t) ?? []), f]);
}

let changed = 0;
const missing = [];
for (const e of entries) {
  const hit = byTitle.get(e.t);
  if (!hit) {
    missing.push(`${e.n} "${e.t}"`);
    continue;
  }
  if (hit.length > 1)
    throw new Error(
      `"${e.t}" is the title of ${hit.length} lessons; cannot tell which one (use --course <course folder>)`,
    );
  const raw = readFileSync(hit[0], "utf8");
  const v = JSON.parse(raw);
  if (v.S.length !== e.S.length)
    throw new Error(
      `${hit[0]}: the page has ${e.S.length} steps, the lesson has ${v.S.length}`,
    );
  v.sk = {
    tpl: e.tpl,
    N: e.N,
    E: e.E,
    S: e.S.map((s) => ({ on: s.on, pk: s.pk ?? null, tag: s.tag ?? null })),
  };
  for (const s of v.S) delete s.sb;
  const text = JSON.stringify(v, null, 1);
  if (text !== raw) {
    changed++;
    if (!CHECK) writeFileSync(hit[0], text);
  }
}
console.log(
  `${entries.length - missing.length} of ${entries.length} sketches ${CHECK ? "checked" : "written"}, ${changed} lesson file${changed === 1 ? "" : "s"} ${CHECK ? "out of date" : "changed"}.`,
);
if (missing.length)
  console.log(
    `No lesson with these titles (nothing written for them): ${missing.join("; ")}`,
  );
if (CHECK && changed) process.exit(1);
