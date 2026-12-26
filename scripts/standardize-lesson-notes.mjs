// One-time rewrite of the "lock rules" Teacher note in every lesson.md, so the lesson text agrees with the
// server-side locks (server/gates.ts). Run: node scripts/standardize-lesson-notes.mjs [--check]
//   - replaces the old "Teacher note (lock rules, ...)" paragraph (3 variants) with ONE standard paragraph;
//   - removes every sentence that tells the AI not to wait or to fetch the next step at once;
//   - touches nothing else (no Prettier over courses/). Safe to run twice: a second run changes nothing.
// With --check it only reports what would change (exit 1 if something would).
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "courses");
const check = process.argv.includes("--check");

const STANDARD =
  "Teacher note (lock rules, read first, the server enforces them): Teach one step at a time. Explain in plain, simple words, completely and in detail. " +
  "After the explanation, ask the ONE understanding question and WAIT; then call check_answer with the learner's own words. " +
  "Only then get step 2 and the code, write the files yourself, give the exact run commands, and WAIT for the learner to report; " +
  "then call check_run. Never fetch the next step or call mark_done early: the server refuses.";

// Same text in 43 lessons (the end of step 1).
const STEP1_END = [
  [
    ` Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes.`,
    ` Then call check_answer with the learner's own words, and only then fetch the next step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here.`,
  ],
  [
    "If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.",
    "If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call check_answer with their next answer and go on.",
  ],
];

// The engagement paragraph keeps its text, minus the two phrases that contradict the locks.
const ENGAGEMENT = [
  [" and never ask the learner to answer)", ")"],
  ["Do not wait for a reply.", "It is a teaser, not a question."],
];

// Lesson 1 of the RAG course was written differently from all the others: it has its own sentences.
const RAG_INTRO = [
  [
    "No gate in this step. Teach the parts in the order below and move on without waiting for any answer.",
    "Teach the parts in the order below, in plain, simple words, completely and in detail, with no code.",
  ],
  [
    "Do not ask the learner any question until Step 3.",
    "Do not ask the learner any question until the one understanding question at the end of this step.",
  ],
  [
    `Teacher note: Say this as a "think about it" line, do not wait: "Think of one question about your own documents that an AI chat cannot answer today. Why can it not answer it?" Then say the answer yourself: it never read those documents, the answer sits in files only the learner has. Then say plainly: "Now let us get your computer ready." Fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes.`,
    `Teacher note: Ask this one question and wait: "Think of one question about your own documents that an AI chat cannot answer today. Why can it not answer it?" A good answer: It never read those documents. The answer sits in files only the learner has. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now let us get your computer ready." Then call check_answer with the learner's own words, and only then fetch the next step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call check_answer with their next answer and go on.`,
  ],
  [
    "No gate in this step. Do not wait for the learner to report the result.",
    "After you give the commands, STOP and wait for the learner to say what they saw.",
  ],
  [
    "Do not wait for them and go on to Step 3.",
    "When they say what they saw, call check_run with their own words, and only then fetch Step 3.",
  ],
  [
    "GATE (the only one in this lesson): wait for the learner's answer to the goal question.",
    "Wait for the learner's answer to the goal question.",
  ],
];

const FORBIDDEN =
  /do not wait|without waiting|fetch the next step at once|No gate in this step|^GATE|Do NOT wait for the learner's answer/im;

function once(text, [from, to], file) {
  const n = text.split(from).length - 1;
  if (n === 0 && text.includes(to)) return text; // already rewritten
  if (n !== 1)
    throw new Error(
      `${file}: expected 1 match of "${from.slice(0, 60)}...", found ${n}`,
    );
  return text.replace(from, () => to);
}

let changed = 0;
for (const course of readdirSync(root, { withFileTypes: true }).filter((d) =>
  d.isDirectory(),
)) {
  for (const lesson of readdirSync(join(root, course.name)).filter((n) =>
    n.startsWith("lesson-"),
  )) {
    const file = join(root, course.name, lesson, "lesson.md");
    if (!existsSync(file)) continue;
    const before = readFileSync(file, "utf8");
    let text = before;
    const isRagIntro =
      course.name === "rag-systems" && lesson.startsWith("lesson-01-");

    // 1. the lock paragraph (a line that starts with it; already standard = leave it)
    const lines = text.split("\n");
    const at = lines.findIndex((l) => l.startsWith("Teacher note (lock rules"));
    if (at < 0) throw new Error(`${file}: no lock rules paragraph`);
    lines[at] = STANDARD;
    text = lines.join("\n");

    // 2. engagement rules
    for (const pair of ENGAGEMENT)
      if (text.includes(pair[0])) text = text.replace(pair[0], () => pair[1]);

    // 3. the end of step 1, and the places that said "do not wait"
    if (isRagIntro) for (const pair of RAG_INTRO) text = once(text, pair, file);
    else if (text.includes(STEP1_END[0][0]) || text.includes(STEP1_END[0][1]))
      for (const pair of STEP1_END) text = once(text, pair, file);

    if (FORBIDDEN.test(text))
      throw new Error(
        `${file}: still has a sentence that contradicts the locks`,
      );
    if (text !== before) {
      changed++;
      if (!check) writeFileSync(file, text);
    }
  }
}
console.log(`${check ? "would change" : "changed"} ${changed} lesson file(s)`);
if (check && changed) process.exit(1);
