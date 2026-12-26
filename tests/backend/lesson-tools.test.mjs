// The lesson texts are read by the AI. Every tool a Teacher note names must be a tool the server really has,
// and the old tool names (from earlier versions of the server) must be gone, or the AI calls something that is not there.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const server = readFileSync(join(root, "server", "mcp.ts"), "utf8");
const TOOLS = new Set(
  [...server.matchAll(/\btool\(\s*"([a-z_]+)"/g)].map((m) => m[1]),
);
const OLD = [
  "list_courses",
  "save_goal",
  "get_lesson_code",
  "get_lesson",
  "confirm_understood",
  "confirm_run",
  "save_progress",
  "answer_and_code",
  "get_code_part",
  "report_and_next",
  "show_code",
  "setup_lesson_code",
];

function lessonFiles() {
  const out = [];
  const courses = join(root, "courses");
  for (const c of readdirSync(courses)) {
    const dir = join(courses, c);
    if (!existsSync(join(dir, "course.json"))) continue;
    for (const l of readdirSync(dir).filter((n) => /^lesson-\d+-/.test(n)))
      out.push(join(dir, l, "lesson.md"));
  }
  return out;
}

test("the server has the tools this test expects to know about", () => {
  for (const t of [
    "my_courses",
    "open_lesson",
    "get_code",
    "unlock_code",
    "ship_and_next",
    "check_project",
  ])
    assert.ok(TOOLS.has(t), t);
});

test("no lesson names a tool that does not exist (old or invented)", () => {
  const bad = [];
  for (const f of lessonFiles()) {
    const text = readFileSync(f, "utf8");
    for (const name of OLD)
      if (new RegExp(`\\b${name}\\b`).test(text))
        bad.push(`${f}: old tool ${name}`);
    // Teacher notes only (the rest is explanation and Python code for the learner).
    for (const line of text.split("\n").filter((x) => /^Teacher note/i.test(x)))
      for (const m of line.matchAll(
        /\b((?:get|check|open|mark|unlock|more|ship|set|my|show)_[a-z_]+)\(/g,
      ))
        if (!TOOLS.has(m[1]))
          bad.push(`${f}: ${m[1]} is not a tool of the server`);
  }
  assert.deepEqual(bad, []);
});

test("every lesson has at least 2 steps, or the code lock could never open", () => {
  for (const f of lessonFiles()) {
    const steps = readFileSync(f, "utf8").split(/^(?=## )/m).length - 1;
    assert.ok(steps >= 2, `${f} has ${steps} step(s)`);
  }
});
