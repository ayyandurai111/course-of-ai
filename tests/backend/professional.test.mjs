// The professional category's MCP server (server/proMcp.ts): real course files, in-memory database, locks ON.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const COURSE = "prompt-context-engineering";
let S, base, token, userId;

before(async () => {
  S = await startServer();
  base = S.base ?? S.url;
  delete S.env.GATES; // the test server starts with the locks off
  for (const { course, lessons } of readCourses(join(root, "courses"))) {
    await S.db.from("courses").upsert(course);
    for (const l of lessons) await S.db.from("lessons").upsert(l);
  }
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email: "pro@example.com", password: "password123" }),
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
  const r = await fetch(base + "/professional/mcp", {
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
  assert.ok(names.includes("start_practice"));
  assert.ok(!names.includes("get_code"));
});

test("one whole lesson, with every lock", async () => {
  assert.match((await call("my_courses")).text, /NOT SET YET/);
  const opened = await call("open_lesson");
  assert.match(opened.text, /Welcome to Prompt and Context Engineering/);
  assert.match(opened.text, /Options: A\./); // the question comes with the explanation
  assert.ok((await call("start_practice", { learner_answer: "B: x" })).error);
  // ask_question stays as a fallback and returns the same question.
  assert.match(
    (await call("ask_question", { learner_reply: "ok, clear" })).text,
    /Why does this course use made-up/,
  );
  wait();
  assert.match(
    (
      await call("start_practice", {
        learner_answer: "B: keep real data private",
      })
    ).text,
    /Your turn/,
  );
  assert.ok((await call("finish_and_next", { takeaway: "facts" })).error);
  wait();
  const work = "Prompt: write status email. Answer: Dear manager, secret-42.";
  assert.match(
    (await call("review_work", { learner_work: work })).text,
    /Checklist/,
  );
  assert.ok(!JSON.stringify(S.db.tables.lesson_state).includes("secret-42"));
  // The introduction needs the work profile first.
  assert.ok((await call("finish_and_next", { takeaway: "facts help" })).error);
  await call("set_work_profile", {
    role: "Office coordinator",
    weekly_task: "status email",
    app: "Claude",
  });
  assert.match(
    (await call("finish_and_next", { takeaway: "facts help" })).text,
    /Saved/,
  );
  assert.match(
    (await call("open_lesson")).text,
    /Your Work, With an AI Helper/,
  );
});

test("free trial stops after lesson 2", async () => {
  await S.db.from("enrollments").delete().eq("user_id", userId);
  await S.db.from("courses").update({ published: true }).eq("id", COURSE);
  await S.db
    .from("progress")
    .upsert({ user_id: userId, course_id: COURSE, lesson: 2 });
  assert.match((await call("open_lesson")).text, /free lessons are finished/);
});
