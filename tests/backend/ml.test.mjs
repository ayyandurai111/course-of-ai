// The ml-dl-engineer category's MCP server (server/mlMcp.ts) and the four-step lesson rule of the importer.
// The lesson files are a small fixture (tests/fixtures/ml-courses), in-memory database, locks ON.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const FIXTURE = join(root, "tests", "fixtures", "ml-courses");
const COURSE = "ml-test";
let S, base, token, userId;

before(async () => {
  S = await startServer();
  base = S.base ?? S.url;
  delete S.env.GATES; // the test server starts with the locks off
  for (const { course, lessons } of readCourses(FIXTURE)) {
    await S.db.from("courses").upsert(course);
    for (const l of lessons) await S.db.from("lessons").upsert(l);
  }
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email: "ml@example.com", password: "password123" }),
  });
  ({
    token,
    user: { id: userId },
  } = await r.json());
  await S.db.from("enrollments").upsert({
    user_id: userId,
    course_id: COURSE,
    status: "active",
    source: "free",
  });
});
after(() => S?.close?.());

async function rpc(method, params) {
  const r = await fetch(base + "/ml-dl-engineer/mcp", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const text = await r.text();
  return JSON.parse(text.replace(/^[\s\S]*?data: /, "")).result;
}
async function call(name, args = {}) {
  const r = await rpc("tools/call", {
    name,
    arguments: { course: COURSE, ...args },
  });
  return { text: r.content[0].text, error: !!r.isError };
}
// Move the lock clock back, as if the learner had taken their time.
const wait = () => {
  for (const r of S.db.tables.lesson_state)
    if (r.phase_at) r.phase_at = new Date(Date.now() - 600_000).toISOString();
};

test("lists its own tools only", async () => {
  const { tools } = await rpc("tools/list", {});
  const names = tools.map((t) => t.name);
  assert.ok(names.includes("next_step"));
  for (const gone of [
    "get_code",
    "ask_question",
    "start_practice",
    "check_run",
  ])
    assert.ok(!names.includes(gone), gone);
});

test("one whole lesson: concept, math, questions, code", async () => {
  assert.match((await call("my_courses")).text, /ML test course/);
  const opened = await call("open_lesson");
  assert.match(opened.text, /Step 1 of 4/);
  assert.match(opened.text, /Loss concept text/);
  assert.doesNotMatch(opened.text, /Loss math text/);
  // Locks ON: no skipping ahead.
  S.env.GATES = "on";
  assert.ok((await call("next_step", { learner_reply: "ok, clear" })).error);
  assert.ok((await call("finish_and_next")).error);
  wait();
  assert.ok((await call("next_step", { learner_reply: "x" })).error);
  const math = await call("next_step", { learner_reply: "ok, clear" });
  assert.match(math.text, /Step 2 of 4/);
  assert.match(math.text, /Loss math text/);
  wait();
  const qa = await call("next_step", { learner_reply: "ok, got it" });
  assert.match(qa.text, /Step 3 of 4/);
  assert.match(qa.text, /Sigma/);
  wait();
  // The answers step needs the learner's answers, not a one-letter reply.
  assert.ok((await call("next_step", { learner_reply: "A" })).error);
  const code = await call("next_step", { learner_reply: "1-A, sum of values" });
  assert.match(code.text, /Step 4 of 4/);
  assert.match(code.text, /```python/);
  assert.match(code.text, /Colab/);
  // The learner's answers are stored (shortened), nothing else is asked for.
  assert.match(JSON.stringify(S.db.tables.lesson_state), /sum of values/);
  assert.match((await call("finish_and_next")).text, /Saved/);
  assert.match((await call("open_lesson")).text, /Overfitting concept text/);
  delete S.env.GATES;
});

test("free trial stops after lesson 2", async () => {
  await S.db.from("enrollments").delete().eq("user_id", userId);
  await S.db.from("courses").update({ published: true }).eq("id", COURSE);
  await S.db
    .from("progress")
    .upsert({ user_id: userId, course_id: COURSE, lesson: 2 });
  assert.match((await call("open_lesson")).text, /free lessons are finished/);
});

test("the other categories do not see this course", async () => {
  const r = await fetch(base + "/professional/mcp", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "open_lesson", arguments: { course: COURSE } },
    }),
  });
  const text = await r.text();
  assert.match(text, /no active subscription|not open to this learner/);
});

// ---- the importer's rule: exactly four steps, the last one with a code block ----
function course(steps, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), "ml-"));
  cpSync(join(FIXTURE, "categories.json"), join(dir, "categories.json"));
  mkdirSync(join(dir, "c", "lesson-01-a"), { recursive: true });
  writeFileSync(
    join(dir, "c", "course.json"),
    JSON.stringify({
      title: "C",
      description: "A course.",
      category: "ml-dl-engineer",
      published: false,
      sort: 1,
      topics: ["x"],
    }),
  );
  writeFileSync(
    join(dir, "c", "lesson-01-a", "lesson.md"),
    `# Lesson 1: A\n\nGoal: g.\n\n${steps.map((s, i) => `## Step ${i + 1}: S\n${s}`).join("\n\n")}\n`,
  );
  if (extra.file) {
    mkdirSync(join(dir, "c", "lesson-01-a", "code"));
    writeFileSync(join(dir, "c", "lesson-01-a", "code", "a.py"), "print(1)\n");
  }
  return dir;
}
const CODE = "```python\nprint(1)\n```";
test("importer: four steps with a code block pass", () =>
  assert.ok(readCourses(course(["a", "b", "c", CODE]))));
test("importer: three steps are refused", () =>
  assert.throws(
    () => readCourses(course(["a", "b", CODE])),
    /exactly 4 steps/,
  ));
test("importer: a code step without a code block is refused", () =>
  assert.throws(
    () => readCourses(course(["a", "b", "c", "no code"])),
    /fenced code block/,
  ));
test("importer: a code/ folder is refused", () =>
  assert.throws(
    () => readCourses(course(["a", "b", "c", CODE], { file: true })),
    /not in a code\/ folder/,
  ));
