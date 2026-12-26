// The lesson locks (server/gates.ts, wired into server/mcp.ts). Real server code, real course files, in-memory database.
// The locks are ON here (the other backend tests run with GATES=off, see tests/helpers/state.mjs).
// GATE_MIN_* are 0 so the flow can run fast, except in the "too early" tests. The migration is tested on real SQLite in d1.test.mjs.
//   node --test tests/backend/gates.test.mjs
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import * as esbuild from "esbuild";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
let S, base, G; // G = the pure gates module, bundled
const COURSE = "ai-harness-engineering"; // lesson 2 has 3 steps
const TWO = "advanced-agents"; // two lessons of 2 steps each (seeded below)

// ---------- helpers (same pattern as functions.test.mjs) ----------
async function seed() {
  for (const { course, lessons } of readCourses(join(root, "courses"))) {
    await S.db.from("courses").upsert(course);
    for (const l of lessons) await S.db.from("lessons").upsert(l);
  }
  const lesson = (n, title) => ({
    course_id: TWO,
    number: n,
    title: `Lesson ${n}: ${title}`,
    header: `# Lesson ${n}: ${title}\n\nGoal: g.`,
    steps: ["## Step 1: A\nOne.", "## Step 2: B\nTwo."],
    files: { "a.py": "print('x')\n", "sub/b.txt": "hi\n" },
  });
  await S.db.from("courses").upsert({
    id: TWO,
    title: "Advanced Agents",
    description: "Second.",
    published: true,
    sort: 2,
  });
  for (const n of [1, 2])
    await S.db.from("lessons").upsert(lesson(n, `Adv ${n}`));
}
let counter = 0;
const ids = new Map(); // token -> user id
// Most tests below are about the locks AFTER the question, so by default a learner who was handed only the explanation is
// treated as having replied and been handed the question (what ask_question does). Tests of that step turn this off.
let autoAsk = true;
const markAsked = (token) => {
  for (const r of S.db.tables.lesson_state)
    if (r.user_id === ids.get(token) && r.phase === "explain" && !r.asked_at)
      r.asked_at = r.phase_at ?? new Date().toISOString();
};
async function signup(
  label = "user",
  email = `${label}${++counter}@example.com`,
) {
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password: "password123" }),
  });
  const { token, user } = await r.json();
  ids.set(token, user.id);
  return { email, token, id: user.id };
}
async function enroll(u, course) {
  await enrollDb(u, course);
}
async function enrollDb(u, course) {
  // The free "enroll" door is gone (access comes from a plan). A plain row stands in for any way of getting access.
  const r = await S.db.from("enrollments").upsert({
    user_id: u.id,
    course_id: course,
    status: "active",
    source: "free",
  });
  assert.equal(r.error, null);
  return { status: 200 };
}
async function tool(key, name, args = {}) {
  const r = await fetch(base + "/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.ok(!body.error, JSON.stringify(body.error));
  const out = {
    text: body.result.content[0].text,
    isError: !!body.result.isError,
  };
  if (
    autoAsk &&
    name === "open_lesson" &&
    !out.isError &&
    /Part 1 of 2/.test(out.text)
  )
    markAsked(key);
  return out;
}
const GOAL = "I want to build a coding agent that fixes failing tests.";
// A learner who owns `course` and has a goal. `lessonsDone` lessons are already finished.
async function learner({
  course = COURSE,
  lessonsDone = course === COURSE ? 1 : 0,
  owns = true,
} = {}) {
  const u = await signup("g");
  if (owns) await enroll(u, course);
  S.db.tables.learner_goals.push({
    user_id: u.id,
    course_id: course,
    goal: GOAL,
    updated_at: new Date().toISOString(),
  });
  for (let i = 1; i <= lessonsDone; i++)
    S.db.tables.progress.push({
      user_id: u.id,
      course_id: course,
      lesson: i,
      done_at: new Date().toISOString(),
    });
  return u;
}
const row = (u, lesson, course = COURSE) =>
  S.db.tables.lesson_state.find(
    (r) => r.user_id === u.id && r.course_id === course && r.lesson === lesson,
  );
const ago = (u, lesson, seconds, course = COURSE) => {
  row(u, lesson, course).phase_at = new Date(
    Date.now() - seconds * 1000,
  ).toISOString();
};
const phase = (u, lesson, course = COURSE) => row(u, lesson, course)?.phase;
const gate = (text) =>
  text.match(/\[Gate: phase=(\w+), next required action=/)?.[1];
const refused = (r, pattern) => {
  assert.equal(
    r.isError,
    true,
    `expected a refusal, got: ${r.text.slice(0, 200)}`,
  );
  if (pattern) assert.match(r.text, pattern);
  // Every refusal says how to tell the learner.
  assert.match(r.text, /kindly, in their own language/);
  assert.match(r.text, /never by number/);
};
const accepted = (r) => assert.equal(r.isError, false, r.text.slice(0, 300));

before(async () => {
  S = await startServer();
  base = S.url;
  await seed();
  // The locks are on for this file; the clock rules are off unless a test turns them on.
  delete S.env.GATES;
  S.env.GATE_MIN_EXPLAIN_SECONDS = "0";
  S.env.GATE_MIN_RUN_SECONDS = "0";
  const outfile = join(root, "build", "test", "gates", "gates.mjs");
  mkdirSync(dirname(outfile), { recursive: true });
  await esbuild.build({
    entryPoints: [join(root, "server", "gates.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile,
    logLevel: "error",
  });
  G = await import(pathToFileURL(outfile).href);
});
after(async () => {
  S.env.GATES = "off";
  delete S.env.GATE_MIN_EXPLAIN_SECONDS;
  delete S.env.GATE_MIN_RUN_SECONDS;
  await S.close();
});

// ---------- the rules, as pure functions ----------
describe("gates.ts (pure rules)", () => {
  const st = (o = {}) =>
    G.toState({
      phase: "explain",
      phase_at: new Date(0).toISOString(),
      max_step: 1,
      asked_at: new Date(0).toISOString(),
      ...o,
    });
  const NOW = 1_000_000_000;
  const at = (s) => new Date(NOW - s * 1000).toISOString();

  test("constants", () => {
    assert.deepEqual(
      [
        G.MIN_EXPLAIN_SECONDS,
        G.MIN_RUN_SECONDS,
        G.MIN_ANSWER_CHARS,
        G.MIN_REPORT_CHARS,
      ],
      [20, 30, 5, 6],
    );
  });
  test("canServeStep: 1 always, 2 needs understood, 3+ needs verified, going back is free", () => {
    assert.equal(G.canServeStep(st(), 3, NOW, 1).ok, true);
    assert.equal(G.canServeStep(st(), 3, NOW, 2).ok, false);
    assert.equal(
      G.canServeStep(st({ phase: "understood" }), 3, NOW, 2).ok,
      true,
    );
    assert.equal(
      G.canServeStep(st({ phase: "understood" }), 3, NOW, 3).ok,
      false,
    );
    assert.equal(G.canServeStep(st({ phase: "coded" }), 3, NOW, 3).ok, false);
    assert.equal(G.canServeStep(st({ phase: "verified" }), 3, NOW, 3).ok, true);
    assert.equal(
      G.canServeStep(st({ phase: "explain", max_step: 3 }), 3, NOW, 1).ok,
      true,
    );
  });
  test("canGetCode needs understood AND step 2 served", () => {
    assert.equal(G.canGetCode(st(), 3, NOW).ok, false);
    assert.equal(
      G.canGetCode(st({ phase: "understood", max_step: 1 }), 3, NOW).ok,
      false,
    );
    assert.equal(
      G.canGetCode(st({ phase: "understood", max_step: 2 }), 3, NOW).ok,
      true,
    );
    assert.equal(
      G.canGetCode(st({ phase: "verified", max_step: 3 }), 3, NOW).ok,
      true,
    );
  });
  test("canConfirmUnderstood: phase, served, time, answer length", () => {
    const good = "a real answer";
    assert.equal(
      G.canConfirmUnderstood(st({ phase_at: at(25) }), 3, NOW, good).ok,
      true,
    );
    assert.equal(
      G.canConfirmUnderstood(st({ phase_at: at(5) }), 3, NOW, good).ok,
      false,
      "too early",
    );
    assert.equal(
      G.canConfirmUnderstood(st({ phase_at: null }), 3, NOW, good).ok,
      false,
      "not served",
    );
    assert.equal(
      G.canConfirmUnderstood(st({ phase_at: at(25) }), 3, NOW, "abcd").ok,
      false,
      "4 chars",
    );
    assert.equal(
      G.canConfirmUnderstood(st({ phase_at: at(25) }), 3, NOW, " ab\u0000cd ")
        .ok,
      false,
      "control characters do not count: abcd is 4",
    );
    assert.equal(
      G.canConfirmUnderstood(st({ phase_at: at(25) }), 3, NOW, "  ab\ncd  ").ok,
      true,
      "a line break is a space: ab cd is 5",
    );
    assert.equal(
      G.canConfirmUnderstood(
        st({ phase: "understood", phase_at: at(25) }),
        3,
        NOW,
        good,
      ).ok,
      false,
    );
    assert.equal(
      G.canConfirmUnderstood(st({ phase_at: at(25) }), 3, NOW, undefined).ok,
      false,
    );
  });
  test("canConfirmUnderstood needs the question to have been handed out", () => {
    assert.equal(
      G.canConfirmUnderstood(
        st({ phase_at: at(25), asked_at: null }),
        3,
        NOW,
        "a real answer",
      ).ok,
      false,
    );
  });
  test("canAskQuestion: phase, explanation served, time, the learner's reply", () => {
    const open = (o = {}) => st({ phase_at: at(25), asked_at: null, ...o });
    assert.equal(G.canAskQuestion(open(), 3, NOW, "ok, understood").ok, true);
    assert.equal(
      G.canAskQuestion(open(), 3, NOW, "ok").ok,
      true,
      "two characters are enough",
    );
    assert.equal(
      G.canAskQuestion(open(), 3, NOW, "k").ok,
      false,
      "one character is not a reply",
    );
    assert.equal(G.canAskQuestion(open(), 3, NOW, " \u0000 ").ok, false);
    assert.equal(G.canAskQuestion(open(), 3, NOW, undefined).ok, false);
    assert.equal(
      G.canAskQuestion(open({ phase_at: at(5) }), 3, NOW, "ok, understood").ok,
      false,
      "too early",
    );
    assert.equal(
      G.canAskQuestion(open({ phase_at: null }), 3, NOW, "ok, understood").ok,
      false,
      "not served",
    );
    assert.equal(
      G.canAskQuestion(open({ phase: "understood" }), 3, NOW, "ok, understood")
        .ok,
      false,
      "wrong phase",
    );
    assert.equal(
      G.canAskQuestion(open(), 3, NOW, "k", { ...G.DEFAULT_CONFIG, off: true })
        .ok,
      true,
    );
  });
  test("the next action names ask_question until the question is handed out", () => {
    assert.match(
      G.nextAction(st({ asked_at: null }), 3),
      /^teach step 1 .*NO question yet.*ask_question/s,
    );
    assert.match(
      G.nextAction(st(), 3),
      /^ask the ONE understanding question .*unlock_code/s,
    );
  });
  test("canConfirmRun: phase, time, report length", () => {
    const coded = (s) => st({ phase: "coded", max_step: 2, phase_at: at(s) });
    assert.equal(G.canConfirmRun(coded(40), 3, NOW, "it worked").ok, true);
    assert.equal(
      G.canConfirmRun(coded(10), 3, NOW, "it worked").ok,
      false,
      "too early",
    );
    assert.equal(G.canConfirmRun(coded(40), 3, NOW, "x").ok, false, "1 char");
    assert.equal(
      G.canConfirmRun(coded(40), 3, NOW, "ok").ok,
      false,
      '"ok" is not a report',
    );
    assert.equal(
      G.canConfirmRun(coded(40), 3, NOW, "done").ok,
      false,
      '"done" is not a report',
    );
    assert.equal(
      G.canConfirmRun(
        st({ phase: "coded", max_step: 2, phase_at: null }),
        3,
        NOW,
        "it worked",
      ).ok,
      false,
      "no clock at all: refused, never waved through",
    );
    assert.equal(
      G.canConfirmRun(
        st({ phase: "understood", phase_at: at(99) }),
        3,
        NOW,
        "it worked",
      ).ok,
      false,
    );
    assert.equal(
      G.canConfirmRun(
        st({ phase: "verified", phase_at: at(99) }),
        3,
        NOW,
        "it worked",
      ).ok,
      false,
    );
  });
  test("canSaveProgress needs verified and the last step", () => {
    assert.equal(
      G.canSaveProgress(st({ phase: "coded", max_step: 3 }), 3, NOW).ok,
      false,
    );
    assert.equal(
      G.canSaveProgress(st({ phase: "verified", max_step: 2 }), 3, NOW).ok,
      false,
    );
    assert.equal(
      G.canSaveProgress(st({ phase: "verified", max_step: 3 }), 3, NOW).ok,
      true,
    );
  });
  test("config off lets everything through; env numbers are read, bad ones ignored", () => {
    const off = G.gateConfig({ GATES: " OFF " });
    assert.equal(off.off, true);
    assert.equal(G.canServeStep(st(), 3, NOW, 3, off).ok, true);
    assert.equal(G.canGetCode(st(), 3, NOW, off).ok, true);
    assert.equal(G.canSaveProgress(st(), 3, NOW, off).ok, true);
    assert.equal(G.gateConfig({ GATES: "on" }).off, false);
    assert.equal(G.gateConfig({}).minExplainSeconds, 20);
    assert.equal(
      G.gateConfig({ GATE_MIN_EXPLAIN_SECONDS: "0", GATE_MIN_RUN_SECONDS: "5" })
        .minRunSeconds,
      5,
    );
    assert.equal(
      G.gateConfig({ GATE_MIN_RUN_SECONDS: "abc" }).minRunSeconds,
      30,
    );
    assert.equal(
      G.gateConfig({ GATE_MIN_RUN_SECONDS: "-4" }).minRunSeconds,
      30,
    );
  });
  test("toState fills defaults for an old row; cleanWords cleans and shortens", () => {
    assert.deepEqual(G.toState({ last_step: 4 }), {
      phase: "explain",
      phase_at: null,
      max_step: 1,
      asked_at: null,
      check_answer: null,
      run_report: null,
    });
    assert.equal(G.toState({ phase: "hacked" }).phase, "explain");
    assert.equal(G.cleanWords("  a\u0000b\n\n c\u202e ", 50), "ab c");
    assert.equal(G.cleanWords("x".repeat(400), 300).length, 300);
    assert.equal(G.cleanWords(42, 10), "");
  });
});

// ---------- through the MCP server ----------
describe("the locks, through the MCP tools", () => {
  test("step 2 is refused before check_answer, and says what to do", async () => {
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE })); // step 1
    const r = await tool(u.token, "open_lesson", { course: COURSE, step: 2 });
    refused(
      r,
      /Step 2 is locked: the learner has not answered the understanding question yet/,
    );
    assert.match(r.text, /WAIT for their reply, then call check_answer/);
    assert.equal(phase(u, 2), "explain");
    assert.equal(row(u, 2).max_step, 1, "a refused step is not counted");
    // Step 3 is refused too, not only step 2.
    refused(
      await tool(u.token, "open_lesson", { course: COURSE, step: 3 }),
      /Step 3 is locked/,
    );
  });

  test("get_code is refused before check_answer, with or without a file name", async () => {
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    refused(
      await tool(u.token, "get_code", { course: COURSE, lesson: 2 }),
      /code is locked/,
    );
    refused(
      await tool(u.token, "get_code", {
        course: COURSE,
        lesson: 2,
        filename: "scripts/ask.py",
      }),
      /code is locked/,
    );
    // Not even with no step ever served.
    const v = await learner();
    refused(
      await tool(v.token, "get_code", { course: COURSE, lesson: 2 }),
      /code is locked/,
    );
  });

  test("the code also needs step 2 to have been taught", async () => {
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "it can take actions",
      }),
    );
    refused(
      await tool(u.token, "get_code", { course: COURSE, lesson: 2 }),
      /step 2 has not been taught yet/,
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
  });

  test("check_answer is refused: step 1 not served, too early, answer too short, wrong phase", async () => {
    const u = await learner();
    refused(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "a fine answer",
      }),
      /question has not been asked yet/,
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));

    // too early
    S.env.GATE_MIN_EXPLAIN_SECONDS = "3600";
    try {
      refused(
        await tool(u.token, "check_answer", {
          course: COURSE,
          learner_answer: "a fine answer",
        }),
        /Too early/,
      );
      assert.equal(phase(u, 2), "explain");
      ago(u, 2, 7200); // two hours later it is accepted
      accepted(
        await tool(u.token, "check_answer", {
          course: COURSE,
          learner_answer: "a fine answer",
        }),
      );
    } finally {
      S.env.GATE_MIN_EXPLAIN_SECONDS = "0";
    }

    // wrong phase: it was already answered
    refused(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "a second answer",
      }),
      /already answered/,
    );

    // answer too short or empty (a fresh learner)
    const v = await learner();
    accepted(await tool(v.token, "open_lesson", { course: COURSE }));
    for (const bad of ["", "   ", "abcd", "\u0000\u0000 \n a b"])
      refused(
        await tool(v.token, "check_answer", {
          course: COURSE,
          learner_answer: bad,
        }),
        /too short/,
      );
    assert.equal(phase(v, 2), "explain");
    assert.equal(row(v, 2).check_answer, null);
  });

  test("check_run is refused: wrong phase, too early, report too short", async () => {
    const u = await learner();
    refused(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "it ran",
      }),
      /Nothing to confirm/,
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    refused(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "it ran",
      }),
      /Nothing to confirm/,
    );
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "it can take actions",
      }),
    );
    refused(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "it ran",
      }),
      /Nothing to confirm/,
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
    assert.equal(phase(u, 2), "coded");

    refused(
      await tool(u.token, "check_run", { course: COURSE, learner_report: "x" }),
      /report is missing/,
    );
    S.env.GATE_MIN_RUN_SECONDS = "3600";
    try {
      refused(
        await tool(u.token, "check_run", {
          course: COURSE,
          learner_report: "it printed hello",
        }),
        /Too early/,
      );
      assert.equal(phase(u, 2), "coded");
    } finally {
      S.env.GATE_MIN_RUN_SECONDS = "0";
    }
    accepted(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "it printed hello",
      }),
    );
    refused(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "again",
      }),
      /already confirmed/,
    );
  });

  test("full happy path, 3-step lesson: step 3 stays locked until check_run", async () => {
    const u = await learner();
    const s1 = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(s1);
    assert.equal(gate(s1.text), "explain");
    assert.match(
      s1.text,
      /\[Gate: phase=explain, next required action=teach step 1/,
    );
    assert.match(s1.text, /Step 1 of 3\./);
    // small models skipped the explanation and asked the question at once: now the reply holds the explanation ONLY
    assert.match(
      s1.text,
      /Part 1 of 2: explain ALL of this step's content to the learner, completely and in detail/,
    );
    assert.match(
      s1.text,
      /explain all of its content completely and in detail, with no set length, NO code, NO question yet/,
    );

    // mark_done too early, at every stage
    refused(
      await tool(u.token, "mark_done", { course: COURSE }),
      /not finished/,
    );

    const cu = await tool(u.token, "check_answer", {
      course: COURSE,
      learner_answer: "a harness lets the model act safely",
    });
    accepted(cu);
    assert.equal(gate(cu.text), "understood");
    refused(
      await tool(u.token, "mark_done", { course: COURSE }),
      /not finished/,
    );

    const s2 = await tool(u.token, "open_lesson", { course: COURSE, step: 2 });
    accepted(s2);
    assert.equal(gate(s2.text), "understood");
    const code = await tool(u.token, "get_code", { course: COURSE, lesson: 2 });
    accepted(code);
    assert.match(code.text, /=== (NEW |CHANGED )?FILE/);
    assert.match(code.text, /folder my-harness/);
    assert.equal(gate(code.text), "coded");
    assert.equal(phase(u, 2), "coded");

    refused(
      await tool(u.token, "open_lesson", { course: COURSE, step: 3 }),
      /Step 3 is locked/,
    );
    refused(
      await tool(u.token, "mark_done", { course: COURSE }),
      /not finished/,
    );

    const cr = await tool(u.token, "check_run", {
      course: COURSE,
      learner_report: "it printed the answer, no errors",
    });
    accepted(cr);
    assert.equal(gate(cr.text), "verified");
    // verified but the last step was never taught
    refused(
      await tool(u.token, "mark_done", { course: COURSE }),
      /not every step has been taught/,
    );

    const s3 = await tool(u.token, "open_lesson", { course: COURSE, step: 3 });
    accepted(s3);
    assert.match(s3.text, /next required action=finish the tests/);
    const saved = await tool(u.token, "mark_done", { course: COURSE });
    accepted(saved);
    assert.match(saved.text, /Saved\./);
    assert.ok(
      S.db.tables.progress.some((p) => p.user_id === u.id && p.lesson === 2),
    );
    // the next lesson starts again from the beginning of the locks
    const next = await tool(u.token, "open_lesson", { course: COURSE });
    assert.equal(gate(next.text), "explain");
    refused(
      await tool(u.token, "open_lesson", { course: COURSE, step: 2 }),
      /Step 2 is locked/,
    );
  });

  test("full happy path, 2-step lesson: the code is in the last step", async () => {
    const u = await learner({ course: TWO });
    accepted(await tool(u.token, "open_lesson", { course: TWO }));
    refused(
      await tool(u.token, "open_lesson", { course: TWO, step: 2 }),
      /Step 2 is locked/,
    );
    accepted(
      await tool(u.token, "check_answer", {
        course: TWO,
        learner_answer: "retrieval then generation",
      }),
    );
    const s2 = await tool(u.token, "open_lesson", { course: TWO, step: 2 });
    accepted(s2);
    assert.match(s2.text, /Step 2 of 2, the last one/);
    refused(await tool(u.token, "mark_done", { course: TWO }), /not finished/);
    accepted(await tool(u.token, "get_code", { course: TWO, lesson: 1 }));
    refused(await tool(u.token, "mark_done", { course: TWO }), /not finished/);
    accepted(
      await tool(u.token, "check_run", {
        course: TWO,
        learner_report: "check passed",
      }),
    );
    accepted(await tool(u.token, "mark_done", { course: TWO }));
    assert.ok(
      S.db.tables.progress.some(
        (p) => p.user_id === u.id && p.course_id === TWO && p.lesson === 1,
      ),
    );
  });

  test("lesson 1 (introduction) needs a goal on top of the locks", async () => {
    const u = await signup("intro");
    await enroll(u, COURSE);
    const s1 = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(s1);
    assert.match(s1.text, /^# Lesson 1/);
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "it needs tools and a loop",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    const code = await tool(u.token, "get_code", { course: COURSE, lesson: 1 });
    accepted(code);
    assert.match(
      code.text,
      /folder my-harness/,
      "the folder is the course's own, not my-agent",
    );
    refused(
      await tool(u.token, "open_lesson", { course: COURSE, step: 3 }),
      /Step 3 is locked/,
    );
    accepted(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "check_setup said all good",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 3 }));
    // locks are satisfied, the goal is still missing
    const noGoal = await tool(u.token, "mark_done", { course: COURSE });
    assert.equal(noGoal.isError, true);
    assert.match(noGoal.text, /what agent they want to build/);
    accepted(
      await tool(u.token, "set_dream_agent", { course: COURSE, goal: GOAL }),
    );
    accepted(await tool(u.token, "mark_done", { course: COURSE }));
  });

  test("a finished lesson is review: no locks", async () => {
    const u = await learner({ lessonsDone: 3 });
    const s3 = await tool(u.token, "open_lesson", {
      course: COURSE,
      lesson: 2,
      step: 3,
    });
    accepted(s3);
    assert.ok(!/\[Gate:/.test(s3.text), "no gate line in review mode");
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
    accepted(
      await tool(u.token, "get_code", {
        course: COURSE,
        lesson: 2,
        filename: "scripts/ask.py",
      }),
    );
    accepted(await tool(u.token, "mark_done", { course: COURSE, lesson: 2 }));
    assert.equal(
      S.db.tables.lesson_state.filter(
        (r) => r.user_id === u.id && r.lesson === 2,
      ).length,
      0,
      "review writes no lock state",
    );
    // the current lesson (4) is still locked
    refused(
      await tool(u.token, "open_lesson", { course: COURSE, step: 2 }),
      /Step 2 is locked/,
    );
  });

  test("resume restores the phase across sessions", async () => {
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "it loops until done",
      }),
    );
    // new session: only the database is left
    let r = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(r);
    assert.equal(gate(r.text), "understood");
    assert.match(r.text, /next required action=call open_lesson with step 2/);
    let list = (await tool(u.token, "my_courses", { brief: true })).text;
    assert.match(list, /Resume: lesson 2, step 1 of 3, phase: understood/);

    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
    // another new session, at "coded": continues at step 2, asks the learner to run it
    r = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(r);
    assert.match(r.text, /\[Resuming: .*step 2 of 3/);
    assert.equal(gate(r.text), "coded");
    assert.match(r.text, /give the exact run commands, then STOP/);
    list = (await tool(u.token, "my_courses", { brief: true })).text;
    assert.match(list, /Resume: lesson 2, step 2 of 3, phase: coded/);
    const lessons = (await tool(u.token, "roadmap", { course: COURSE })).text;
    assert.match(lessons, /stopped at step 2 of 3, phase: coded/);
    // the phase is not lost or reset by asking again, and the run clock keeps its start
    const stamp = row(u, 2).phase_at;
    accepted(
      await tool(u.token, "get_code", {
        course: COURSE,
        lesson: 2,
        filename: "scripts/ask.py",
      }),
    );
    assert.equal(row(u, 2).phase_at, stamp);
    assert.equal(phase(u, 2), "coded");
  });

  test("an old row from before the migration cannot dead-end the learner", async () => {
    const u = await learner();
    // what an old row looks like: a late step saved, no lock columns at all
    S.db.tables.lesson_state.push({
      user_id: u.id,
      course_id: COURSE,
      lesson: 2,
      last_step: 3,
      total_steps: 3,
      updated_at: new Date().toISOString(),
    });
    const r = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(r);
    assert.match(
      r.text,
      /Step 1 of 3\./,
      "resumes at the first open step, not at a locked one",
    );
    assert.equal(gate(r.text), "explain");
    refused(
      await tool(u.token, "open_lesson", { course: COURSE, step: 3 }),
      /Step 3 is locked/,
    );
  });

  test("going back is always allowed, and max_step never goes down", async () => {
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "it loops until done",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    assert.equal(row(u, 2).max_step, 2);
    const back = await tool(u.token, "open_lesson", {
      course: COURSE,
      step: 1,
    });
    accepted(back);
    assert.equal(row(u, 2).max_step, 2);
    assert.equal(row(u, 2).last_step, 1);
    assert.equal(
      phase(u, 2),
      "understood",
      "going back does not undo what was confirmed",
    );
  });

  test("two learners are isolated", async () => {
    const a = await learner();
    const b = await learner();
    accepted(await tool(a.token, "open_lesson", { course: COURSE }));
    accepted(
      await tool(a.token, "check_answer", {
        course: COURSE,
        learner_answer: "a's own words",
      }),
    );
    accepted(await tool(a.token, "open_lesson", { course: COURSE, step: 2 }));
    // b has done nothing: everything is still locked for b
    refused(
      await tool(b.token, "open_lesson", { course: COURSE, step: 2 }),
      /Step 2 is locked/,
    );
    refused(
      await tool(b.token, "get_code", { course: COURSE, lesson: 2 }),
      /code is locked/,
    );
    refused(
      await tool(b.token, "check_answer", {
        course: COURSE,
        learner_answer: "b's words",
      }),
      /question has not been asked/,
    );
    assert.equal(phase(a, 2), "understood");
    assert.equal(row(b, 2), undefined);
  });

  test("a free-trial learner is gated too, and still cannot pass lesson 2", async () => {
    const u = await signup("trial"); // owns nothing: every published course is a trial
    // lesson 1: the introduction
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "tools and a loop",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 1 }));
    accepted(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "all good",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 3 }));
    accepted(
      await tool(u.token, "set_dream_agent", { course: COURSE, goal: GOAL }),
    );
    accepted(await tool(u.token, "mark_done", { course: COURSE }));
    // lesson 2 (free): through the locks
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "a harness around it",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
    accepted(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "it ran",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 3 }));
    const done = await tool(u.token, "mark_done", { course: COURSE });
    accepted(done);
    assert.match(done.text, /FREE TRIAL COMPLETE/);
    // lesson 3: not part of the trial, whichever tool asks
    for (const [name, args] of [
      ["open_lesson", { course: COURSE }],
      ["open_lesson", { course: COURSE, lesson: 3 }],
      ["get_code", { course: COURSE, lesson: 3 }],
      ["check_answer", { course: COURSE, learner_answer: "trying anyway" }],
      ["check_run", { course: COURSE, learner_report: "trying anyway" }],
      ["mark_done", { course: COURSE }],
    ]) {
      const r = await tool(u.token, name, args);
      assert.equal(r.isError, true, name);
      assert.match(r.text, /not part of the free trial/, name);
    }
    assert.ok(
      !S.db.tables.lesson_state.some(
        (r) => r.user_id === u.id && r.lesson === 3,
      ),
    );
  });

  test("admins are gated too", async () => {
    const admin = await signup("admin");
    S.env.ADMIN_EMAILS = admin.email;
    try {
      accepted(await tool(admin.token, "open_lesson", { course: COURSE }));
      refused(
        await tool(admin.token, "open_lesson", { course: COURSE, step: 2 }),
        /Step 2 is locked/,
      );
      refused(
        await tool(admin.token, "get_code", { course: COURSE, lesson: 1 }),
        /code is locked/,
      );
      accepted(
        await tool(admin.token, "check_answer", {
          course: COURSE,
          learner_answer: "admin testing",
        }),
      );
      accepted(
        await tool(admin.token, "open_lesson", { course: COURSE, step: 2 }),
      );
    } finally {
      delete S.env.ADMIN_EMAILS;
    }
  });

  test("the learner's words are stored, cleaned and shortened", async () => {
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    const long = "a".repeat(450);
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: `  hello\u0000\n\n world ${long}`,
      }),
    );
    assert.equal(row(u, 2).check_answer.length, 300);
    assert.ok(row(u, 2).check_answer.startsWith("hello world aaa"));
    assert.ok(
      ![...row(u, 2).check_answer].some((c) => c.charCodeAt(0) < 32),
      "no control characters stored",
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
    accepted(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "b".repeat(700),
      }),
    );
    assert.equal(row(u, 2).run_report.length, 500);
    assert.equal(phase(u, 2), "verified");
  });

  test("the database failing closes the locks, it does not open them", async () => {
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    S.db.failOn = { table: "lesson_state", op: "select" };
    try {
      for (const [name, args] of [
        ["open_lesson", { course: COURSE, step: 1 }],
        ["get_code", { course: COURSE, lesson: 2 }],
        ["check_answer", { course: COURSE, learner_answer: "some answer" }],
        ["mark_done", { course: COURSE }],
      ]) {
        const r = await tool(u.token, name, args);
        assert.equal(r.isError, true, name);
        assert.match(r.text, /try again/i, name);
      }
    } finally {
      S.db.failOn = null;
    }
  });

  test("the teaching rules describe the five steps, the two stops and the two tools", async () => {
    const u = await learner();
    const guide = (await tool(u.token, "my_courses")).text;
    assert.match(guide, /unlock_code/);
    assert.match(guide, /ship_and_next/);
    assert.match(guide, /more_code/);
    assert.match(guide, /check_answer/); // the older single tools stay documented as the fallback
    assert.match(guide, /check_run/);
    assert.match(guide, /FIRST STOP POINT/);
    assert.match(guide, /SECOND STOP POINT/);
    assert.match(guide, /enforced by the server/);
    assert.match(guide, /not an autonomous coding agent/); // agent-tuned free models tend to build ahead
    const briefText = (await tool(u.token, "my_courses", { brief: true })).text;
    assert.match(briefText, /not an autonomous coding agent/);
    const brief = (await tool(u.token, "my_courses", { brief: true })).text;
    assert.match(brief, /unlock_code/);
    assert.match(brief, /ship_and_next/);
    assert.match(brief, /STOP/);
  });

  test("GATES=off restores the old behaviour", async () => {
    const u = await learner();
    S.env.GATES = "off";
    try {
      const s3 = await tool(u.token, "open_lesson", {
        course: COURSE,
        step: 3,
      });
      accepted(s3);
      assert.ok(!/\[Gate:/.test(s3.text));
      accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
      accepted(
        await tool(u.token, "check_answer", {
          course: COURSE,
          learner_answer: "x",
        }),
      ); // nothing to confirm
      const saved = await tool(u.token, "mark_done", { course: COURSE });
      accepted(saved);
      assert.match(saved.text, /Saved\./);
      // and the old lock rules (order, trial) are still there
      refused_old(
        await tool(u.token, "open_lesson", { course: COURSE, lesson: 5 }),
        /locked/,
      );
    } finally {
      delete S.env.GATES;
    }
  });
});
const refused_old = (r, pattern) => {
  assert.equal(r.isError, true);
  assert.match(r.text, pattern);
};

// ---------- the rules reach the AI, and an old clock cannot be reused ----------
describe("instructions to the AI, and the clock of the understanding question", () => {
  test("initialize carries the short rules and points at my_courses", async () => {
    const u = await learner();
    const r = await fetch(base + "/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        authorization: `Bearer ${u.token}`,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "t", version: "1" },
        },
      }),
    });
    assert.equal(r.status, 200);
    const { result } = await r.json();
    assert.match(result.instructions, /Call my_courses first/);
    assert.match(result.instructions, /learner's own words/);
    assert.equal(
      result.serverInfo.name,
      "ai-courses",
      "the normal reply is kept",
    );
  });

  test("every lesson reply carries the standing rules, before the Gate line", async () => {
    const u = await learner();
    const r = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(r);
    assert.match(
      r.text,
      /\[Always: teach one step, then STOP[\s\S]*\[Gate: phase=explain/,
    );
    assert.match(
      r.text,
      /Never say the code worked unless the learner tells you/,
    );
  });

  test("serving step 1 again restarts the clock: an old stamp cannot let the AI answer at once", async () => {
    S.env.GATE_MIN_EXPLAIN_SECONDS = "20";
    try {
      const u = await learner();
      accepted(await tool(u.token, "open_lesson", { course: COURSE }));
      ago(u, 2, 3600); // the first serve was an hour ago (an earlier session)
      accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 1 }));
      const age = (Date.now() - Date.parse(row(u, 2).phase_at)) / 1000;
      assert.ok(age < 10, `the clock was restarted, it is ${age}s old`);
      refused(
        await tool(u.token, "check_answer", {
          course: COURSE,
          learner_answer: "it can take actions",
        }),
        /Too early/,
      );
    } finally {
      S.env.GATE_MIN_EXPLAIN_SECONDS = "0";
    }
  });

  test('a report of "ok" or "done" is refused; real words are accepted', async () => {
    S.env.GATE_MIN_RUN_SECONDS = "0";
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "it can take actions",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
    refused(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "ok",
      }),
      /report is missing/,
    );
    refused(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "done",
      }),
      /report is missing/,
    );
    accepted(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "it printed the answer",
      }),
    );
    assert.equal(phase(u, 2), "verified");
  });
});

// ---------- a learner comes back after a break: a NEW session, the AI remembers nothing ----------
describe("coming back after a break", () => {
  const DAYS = (n) => new Date(Date.now() - n * 24 * 3600 * 1000).toISOString();
  const toCoded = async (u) => {
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "it can take actions",
      }),
    );
    accepted(await tool(u.token, "open_lesson", { course: COURSE, step: 2 }));
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
  };

  test("two days later the reply says it is a new session and what to do first; a fresh reply does not", async () => {
    const u = await learner();
    accepted(await tool(u.token, "open_lesson", { course: COURSE }));
    row(u, 2).updated_at = DAYS(2);
    const back = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(back);
    assert.match(back.text, /\[Returning learner: .*about 2 days ago/s);
    assert.match(back.text, /call check_project ONCE/);
    assert.match(
      back.text,
      /Never write again a file that is already in the folder/,
    );
    const again = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(again);
    assert.doesNotMatch(
      again.text,
      /Returning learner/,
      "the stamp was refreshed by the call before",
    );
  });

  test("code already handed out (coded): the AI must look at the folder, not write everything again", async () => {
    const u = await learner();
    await toCoded(u);
    row(u, 2).updated_at = DAYS(2);
    const back = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(back);
    assert.match(
      back.text,
      /\[Resuming: last time the learner stopped at step 2/,
    );
    assert.match(
      back.text,
      /files are probably in the learner's project folder/,
    );
    assert.match(back.text, /BEFORE you write anything/);
    assert.match(back.text, /Returning learner/);
    assert.equal(gate(back.text), "coded");
  });

  test("already ran the code (verified): go on with the tests that are left", async () => {
    S.env.GATE_MIN_RUN_SECONDS = "0";
    const u = await learner();
    await toCoded(u);
    accepted(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "it printed the answer",
      }),
    );
    row(u, 2).updated_at = DAYS(3);
    const back = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(back);
    assert.match(back.text, /already ran the code/);
    assert.match(back.text, /about 3 days ago/);
  });

  test("my_courses names the folder to check only when there is real progress", async () => {
    const fresh = await learner({ lessonsDone: 0 });
    const first = await tool(fresh.token, "my_courses", {});
    assert.doesNotMatch(first.text, /Project folder: /);
    accepted(await tool(fresh.token, "open_lesson", { course: COURSE })); // only step 1 of the first lesson: no progress yet
    const still = await tool(fresh.token, "my_courses", {});
    assert.doesNotMatch(still.text, /Project folder: /);
    const back = await learner(); // one finished lesson
    const withProgress = await tool(back.token, "my_courses", {});
    assert.match(withProgress.text, /Project folder: /);
  });

  test("the full rules have a section for the learner who comes back", async () => {
    const u = await learner();
    const r = await tool(u.token, "my_courses", {});
    assert.match(
      r.text,
      /Coming back after a break \(a new session, even days later\)/,
    );
    assert.match(r.text, /Do NOT write them again/);
    const brief = await tool(u.token, "my_courses", { brief: true });
    assert.match(brief.text, /Coming back after a break/);
  });
});

// ---------- STOP 1 -> 2: the explanation first, the question only after the learner replied ----------
describe("step 1 comes in two replies", () => {
  const QUESTION = /Ask this one question and wait/;
  test("open_lesson gives the explanation only; ask_question gives the question; both stops are locked", async () => {
    autoAsk = false;
    try {
      const u = await learner();
      const s1 = await tool(u.token, "open_lesson", { course: COURSE });
      accepted(s1);
      assert.doesNotMatch(
        s1.text,
        QUESTION,
        "the question is not in the explanation reply",
      );
      assert.doesNotMatch(
        s1.text,
        /End it with the ONE understanding question/,
        "the header does not promise a question yet",
      );
      assert.doesNotMatch(
        s1.text,
        /then ask the learner/i,
        "the story's own note does not ask anything either",
      );
      assert.match(s1.text, /Part 1 of 2/);
      assert.match(s1.text, /call ask_question with their own words/);
      assert.equal(row(u, 2).asked_at ?? null, null);
      // the answer lock is closed until the question was handed out
      refused(
        await tool(u.token, "unlock_code", {
          course: COURSE,
          learner_answer: "a harness lets the model act",
        }),
        /question has not been asked yet/,
      );
      refused(
        await tool(u.token, "open_lesson", { course: COURSE, step: 2 }),
        /Step 2 is locked/,
      );
      // too early, and a missing reply, are refused
      S.env.GATE_MIN_EXPLAIN_SECONDS = "3600";
      try {
        refused(
          await tool(u.token, "ask_question", {
            course: COURSE,
            learner_reply: "ok, understood",
          }),
          /Too early/,
        );
      } finally {
        S.env.GATE_MIN_EXPLAIN_SECONDS = "0";
      }
      refused(
        await tool(u.token, "ask_question", {
          course: COURSE,
          learner_reply: " ",
        }),
        /reply is missing/,
      );
      assert.equal(
        row(u, 2).asked_at ?? null,
        null,
        "a refusal changes nothing",
      );

      const q = await tool(u.token, "ask_question", {
        course: COURSE,
        learner_reply: "ok, I understood",
      });
      accepted(q);
      assert.match(q.text, QUESTION);
      assert.match(q.text, /then STOP/);
      assert.equal(gate(q.text), "explain");
      assert.match(
        q.text,
        /next required action=ask the ONE understanding question/,
      );
      assert.ok(
        row(u, 2).asked_at,
        "the time the question was handed out is stored",
      );
      // asking again (the reply was lost) gives the same question and keeps the clock
      const stamp = row(u, 2).asked_at;
      const again = await tool(u.token, "ask_question", {
        course: COURSE,
        learner_reply: "ok",
      });
      accepted(again);
      assert.match(again.text, QUESTION);
      assert.equal(row(u, 2).asked_at, stamp);
      // now the answer is accepted, and ask_question is closed
      accepted(
        await tool(u.token, "unlock_code", {
          course: COURSE,
          learner_answer: "a harness lets the model act",
        }),
      );
      assert.equal(phase(u, 2), "coded");
      refused(
        await tool(u.token, "ask_question", {
          course: COURSE,
          learner_reply: "ok, again",
        }),
        /already answered/,
      );
    } finally {
      autoAsk = true;
    }
  });

  test("the answer has its own clock, which starts when the question is handed out", async () => {
    autoAsk = false;
    try {
      const u = await learner();
      accepted(await tool(u.token, "open_lesson", { course: COURSE }));
      accepted(
        await tool(u.token, "ask_question", {
          course: COURSE,
          learner_reply: "ok, understood",
        }),
      );
      S.env.GATE_MIN_EXPLAIN_SECONDS = "3600";
      try {
        refused(
          await tool(u.token, "check_answer", {
            course: COURSE,
            learner_answer: "a fine answer",
          }),
          /Too early/,
        );
        ago(u, 2, 7200);
        accepted(
          await tool(u.token, "check_answer", {
            course: COURSE,
            learner_answer: "a fine answer",
          }),
        );
      } finally {
        S.env.GATE_MIN_EXPLAIN_SECONDS = "0";
      }
    } finally {
      autoAsk = true;
    }
  });

  test("an old row (explanation seen, nothing about the question) still reaches the question", async () => {
    autoAsk = false;
    try {
      const u = await learner();
      S.db.tables.lesson_state.push({
        user_id: u.id,
        course_id: COURSE,
        lesson: 2,
        last_step: 1,
        total_steps: 3,
        updated_at: new Date().toISOString(),
        phase: "explain",
        phase_at: new Date(Date.now() - 600000).toISOString(),
        max_step: 1,
      });
      accepted(
        await tool(u.token, "ask_question", {
          course: COURSE,
          learner_reply: "ok, understood",
        }),
      );
      assert.ok(row(u, 2).asked_at);
    } finally {
      autoAsk = true;
    }
  });

  test("a step 1 that cannot be split (no question section) is served whole, and counts as asked", async () => {
    autoAsk = false;
    try {
      const u = await learner({ course: TWO, lessonsDone: 0 });
      const s1 = await tool(u.token, "open_lesson", { course: TWO });
      accepted(s1);
      assert.match(s1.text, /One\./);
      assert.ok(row(u, 1, TWO).asked_at, "the question went out with the step");
      accepted(
        await tool(u.token, "check_answer", {
          course: TWO,
          learner_answer: "a fine answer",
        }),
      );
    } finally {
      autoAsk = true;
    }
  });

  test("every real lesson of every course splits into an explanation and a question", async () => {
    for (const { course, lessons } of readCourses(join(root, "courses"))) {
      if (course.category !== "developer") continue; // other header wording
      for (const l of lessons) {
        const text = l.steps[0];
        const at = text.lastIndexOf("\n### ");
        assert.ok(
          at > 0,
          `${course.id} lesson ${l.number}: step 1 has a last section`,
        );
        assert.match(
          text.slice(at),
          /Teacher note:\s*Ask this one question/,
          `${course.id} lesson ${l.number}`,
        );
        assert.ok(
          l.header.includes(
            "End it with the ONE understanding question and WAIT for the learner's own answer.",
          ),
          `${course.id} lesson ${l.number}: header sentence`,
        );
      }
    }
  });
});
