// Gives every PROFESSIONAL lesson that has no hand-made sticky-note sketch one, made from the lesson's own diagram data.
//
//   node scripts/derive-sketches.mjs            write `sk` (marked "auto": true) into visual.json
//   node scripts/derive-sketches.mjs --check    change nothing; fail if a file is out of date (for CI)
//
// What it uses: the four notes, the arrows, what lights up at each step and the speech tag of each step (all already in
// visual.json), plus a layout chosen from the arrows (a fan or a Y-shape of arrows is "branches") and from the lesson's
// title (permissions -> gate, loops -> loop, checks -> checklist, projects and briefs -> kit, workflows -> conveyor).
// A hand-made sketch (scripts/import-sketches.mjs; no "auto" mark) is never touched, and replaces an auto one.
// To change the layout of one auto lesson, put it in LAYOUT below, or send a hand-made sketch.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const CHECK = process.argv.includes("--check");
const COURSES = "courses";

// The layout of each lesson, chosen from what the lesson teaches (not from the shape of its arrows), so neighbouring
// lessons do not look alike. Key: course short name + lesson number. A lesson that is not listed falls back to the title
// rules below. The layouts: stairs, belt, gate, tree, funnel, cycle, check, kit, hub, road, versus, pyramid, matrix,
// bridge (arc), spine.
const COURSE_KEY = {
  agents: "ai-agents-automation-for-office-work",
  fin: "ai-for-finance-professionals",
  hr: "ai-for-hr-professionals",
  mkt: "ai-for-marketing-professionals",
  pce: "prompt-context-engineering",
};
const BY_LESSON = {
  // agents
  "agents-01": "road", // a tour: who it is for, what you will do, how a lesson runs, your kit
  "agents-02": "belt", // work handed over, step by step, with limits first
  "agents-03": "versus", // a quick answer or a whole task
  "agents-04": "matrix", // which work suits an agent: four tests
  "agents-05": "gate", // permissions and approval
  "agents-06": "cycle", // the task loop
  "agents-07": "hub", // global instructions and projects around standing context
  "agents-08": "spine", // build a skill, one stage after another
  "agents-09": "kit", // a bundle of expertise
  "agents-10": "arc", // the bridge between the agent and your browser
  "agents-11": "road", // one file travelling through four apps
  "agents-12": "stairs", // a weekly task you build up and then leave running
  "agents-13": "versus", // two products side by side
  "agents-14": "belt", // test account, read, ask, check
  "agents-15": "hub", // the agent's own address in the middle
  "agents-16": "pyramid", // stop first, then look, cut access, fix
  // finance
  "fin-01": "spine",
  "fin-02": "versus", // numbers against guesses
  "fin-03": "kit",
  "fin-04": "gate", // mask before you paste
  "fin-05": "funnel", // a task, a file and a check come together
  "fin-06": "belt",
  "fin-07": "check", // tie out before you trust
  "fin-08": "arc", // bridge the gap between bank and ledger
  "fin-09": "road", // a month-end timeline
  "fin-10": "spine",
  "fin-11": "matrix", // threshold, audience, drivers, unknowns
  "fin-12": "cycle", // scenarios and assumptions, again and again
  "fin-13": "pyramid", // three parts, built up to the slides
  "fin-14": "arc", // a bridge to people who are not finance
  "fin-15": "hub", // a dashboard with its parts around it
  // HR
  "hr-01": "stairs",
  "hr-02": "matrix", // four kinds of HR work
  "hr-03": "pyramid", // connector, project, skill: layer by layer
  "hr-04": "gate", // what not to share
  "hr-05": "hub", // a project with files, rules and an example around it
  "hr-06": "belt", // folder, intake, push back, open items
  "hr-07": "hub", // one role spec feeds three documents
  "hr-08": "versus", // the AI's screen against the human decision
  "hr-09": "spine",
  "hr-10": "road", // a week of onboarding
  "hr-11": "stairs",
  "hr-12": "check",
  "hr-13": "funnel", // the policy and its context come together as a draft
  "hr-14": "tree",
  "hr-15": "belt", // input, output, actions, next step
  "hr-16": "arc", // from the question across to the experts
  // marketing
  "mkt-01": "matrix",
  "mkt-02": "pyramid", // your facts under the AI's work, you decide on top
  "mkt-03": "kit",
  "mkt-04": "funnel", // search, table, check links
  "mkt-05": "pyramid", // real words, groups, evidence, assumptions
  "mkt-06": "matrix", // what you can and cannot say
  "mkt-07": "kit",
  "mkt-08": "versus", // do and do not
  "mkt-09": "hub", // one core piece, many channels
  "mkt-10": "tree", // one brief, three outputs
  "mkt-11": "stairs",
  "mkt-12": "belt",
  "mkt-13": "road", // a launch timeline
  "mkt-14": "gate", // read or change
  "mkt-15": "spine",
  "mkt-16": "cycle", // test, learn, next test
  "mkt-17": "belt",
  // prompt course
  "pce-01": "kit",
};
const SHORT = Object.fromEntries(
  Object.entries(COURSE_KEY).map(([k, v]) => [v, k]),
);

// Title rules, first match wins. Only lessons whose arrows form a chain can use these layouts.
const RULES = [
  [
    "gate",
    /permission|approval|confidential|not to share|what not|connect|connector|read or change|mask|fair screening|controls?\b|compliance|safely/i,
  ],
  [
    "cycle",
    /loop|improve|again|repeat|goes wrong|stop and fix|learn from|learning brief|weekly|scheduled|test you can/i,
  ],
  [
    "check",
    /checking|tie out|checklist|verify|audit|rubric|reading campaign|performance/i,
  ],
  [
    "kit",
    /project|kit|set it up|setup|framework|brief|standing context|plugin|skills|persona|voice|role spec|guide|template|one home|messaging|faq|policy/i,
  ],
  [
    "belt",
    /one conversation|pipeline|workflow|reconcil|close plan|one piece|channels|onboarding|offer process|analysis|excel|csv|forecast|dashboard|slides|research|browser|one file|email a task|calendar|portal|images|design|survey/i,
  ],
];

function layoutFor(key, title, pattern) {
  const [course, lesson] = key.split("/");
  const id = `${SHORT[course]}-${lesson.slice(7, 9)}`;
  if (BY_LESSON[id]) return BY_LESSON[id];
  if (pattern === "[[0,1],[1,2],[1,3]]" || pattern === "[[0,1],[0,2],[0,3]]")
    return "tree"; // arrows that branch
  if (pattern === "[[0,2],[1,2],[2,3]]") return "funnel"; // two arrows that meet
  if (pattern !== "[[0,1],[1,2],[2,3]]") return "check"; // arrows that do not form a path: a checklist draws none
  for (const [tpl, re] of RULES) if (re.test(title)) return tpl;
  return "stairs";
}

// The small text under a note title is a teaser: the whole sentence shows in the speech tag when the note lights up.
// So it is kept only when it fits whole (at most 24 letters) and says more than the title; otherwise it is left blank.
function teaser(text, title) {
  const t = (text ?? "").trim();
  const norm = (x) =>
    x
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, "")
      .trim();
  if (!t || t.length > 24 || norm(t) === norm(title)) return "";
  return t;
}

function derive(v, key) {
  const ids = Object.keys(v.N);
  const ix = Object.fromEntries(ids.map((k, i) => [k, i]));
  const E = Object.values(v.E).map(([a, b]) => [ix[a], ix[b]]);
  const pattern = JSON.stringify(E);
  return {
    tpl: layoutFor(key, v.t, pattern),
    N: ids.map((k, i) => [
      v.N[k][3],
      v.N[k][4],
      i < v.S.length - 1 ? teaser(v.S[i].bub?.[1], v.N[k][3]) : "",
    ]),
    E,
    S: v.S.map((s) => {
      const last = s.ed?.length ? v.E[s.ed[s.ed.length - 1]] : null;
      return {
        on: s.on.map((x) => ix[x]),
        pk: last ? [ix[last[0]], ix[last[1]]] : null,
        tag: s.bub ? [ix[s.bub[0]], s.bub[1], s.bub[2]] : null,
      };
    }),
    auto: true,
  };
}

let made = 0;
let kept = 0;
let changed = 0;
const count = {};
for (const course of readdirSync(COURSES)) {
  const cj = join(COURSES, course, "course.json");
  if (
    !existsSync(cj) ||
    JSON.parse(readFileSync(cj, "utf8")).category !== "professional"
  )
    continue;
  for (const lesson of readdirSync(join(COURSES, course)).sort()) {
    const file = join(COURSES, course, lesson, "visual.json");
    if (!existsSync(file)) continue;
    const raw = readFileSync(file, "utf8");
    const v = JSON.parse(raw);
    if (v.sk && !v.sk.auto) {
      kept++;
      continue;
    }
    v.sk = derive(v, `${course}/${lesson}`);
    for (const s of v.S) delete s.sb;
    made++;
    count[v.sk.tpl] = (count[v.sk.tpl] ?? 0) + 1;
    const text = JSON.stringify(v, null, 1);
    if (text !== raw) {
      changed++;
      if (!CHECK) writeFileSync(file, text);
    }
  }
}
console.log(
  `${made} lessons ${CHECK ? "checked" : "given"} an auto sketch (${Object.entries(
    count,
  )
    .map(([k, n]) => `${k} ${n}`)
    .join(
      ", ",
    )}); ${kept} hand-made kept; ${changed} file${changed === 1 ? "" : "s"} ${CHECK ? "out of date" : "changed"}.`,
);
if (CHECK && changed) process.exit(1);
