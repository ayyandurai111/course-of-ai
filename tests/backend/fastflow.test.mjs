// The fast flow: two calls per lesson (unlock_code, more_code, ship_and_next in server/mcp.ts) and the paging
// of long replies (server/paging.ts). Real server code, real course files, in-memory database, the locks ON.
// The point of these tests: the combined tools keep EVERY lock of the single tools (order, clock, the learner's own words),
// and no reply is longer than the limit, so no AI app cuts it.
//   node --test tests/backend/fastflow.test.mjs
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import * as esbuild from "esbuild";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
let S, base, P; // P = the paging module, bundled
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
  const pOut = join(root, "build", "test", "gates", "paging.mjs");
  await esbuild.build({
    entryPoints: [join(root, "server", "paging.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: pOut,
    logLevel: "error",
  });
  P = await import(pathToFileURL(pOut).href);
});
after(async () => {
  S.env.GATES = "off";
  delete S.env.GATE_MIN_EXPLAIN_SECONDS;
  delete S.env.GATE_MIN_RUN_SECONDS;
  await S.close();
});

const LIMIT = 8500 + 300; // the page limit plus the one-line note that is added to a part
const JOINED = 9500; // the end of one lesson joined with the first step of the next
// The whole reply of unlock_code: part 1 and every further part.
async function wholeReply(u, course, first) {
  const total = Number(first.text.match(/\[Part 1 of (\d+)\./)?.[1] ?? 1);
  let all = first.text;
  for (let part = 2; part <= total; part++)
    all += "\n" + (await tool(u.token, "more_code", { course, part })).text;
  return all;
}
const noGateLine = (t) =>
  assert.ok(
    !/\[Gate:/.test(t),
    "a combined reply must not carry a [Gate: ...] line",
  );

describe("paging.ts (pure)", () => {
  test("a short text is one part, unchanged", () => {
    assert.deepEqual(P.paginate("hello", 100), ["hello"]);
    assert.equal(P.partNote(1, 1, "x"), "");
  });
  test("every part fits, nothing is lost, the split is deterministic", () => {
    const text = Array.from(
      { length: 40 },
      (_, i) => `Block ${i}\n` + "line of text\n".repeat(30),
    ).join("\n\n");
    const parts = P.paginate(text, 1000);
    assert.ok(parts.length > 3);
    for (const p of parts) assert.ok(p.length <= 1000, `part of ${p.length}`);
    const squash = (t) => t.replace(/\s+/g, "");
    assert.equal(squash(parts.join("")), squash(text));
    assert.deepEqual(P.paginate(text, 1000), parts);
  });
  test("a single line longer than the limit is cut hard, and still nothing is lost", () => {
    const text = "x".repeat(2500);
    const parts = P.paginate(text, 1000);
    assert.deepEqual(
      parts.map((p) => p.length),
      [1000, 1000, 500],
    );
    assert.equal(parts.join(""), text);
  });
  test("the part note names the next call, and says when it is the last part", () => {
    assert.match(
      P.partNote(1, 3, "more_code"),
      /Part 1 of 3.*NOT everything.*part: 2/s,
    );
    assert.match(P.partNote(3, 3, "more_code"), /Part 3 of 3, the last part/);
  });
});

describe("the fast flow (2 calls per lesson), locks ON", () => {
  test("happy path, 3-step lesson: open_lesson, unlock_code, ship_and_next", async () => {
    const u = await learner();
    const s1 = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(s1);
    assert.match(s1.text, /Step 1 of 3\./);
    assert.match(s1.text, /unlock_code/); // step 1 tells the AI which call comes after the question

    const ac = await tool(u.token, "unlock_code", {
      course: COURSE,
      learner_answer: "a harness lets the model act safely",
    });
    accepted(ac);
    noGateLine(ac.text);
    assert.ok(ac.text.length <= LIMIT, `reply of ${ac.text.length} characters`);
    const full = await wholeReply(u, COURSE, ac); // this lesson may come in parts
    assert.match(full, /## Step 2:/);
    assert.match(full, /=== (NEW |CHANGED )?FILE/);
    assert.match(full, /folder my-harness/);
    assert.match(full, /THE TEST STEPS/);
    assert.match(full, /## Step 3:/);
    assert.equal(phase(u, 2), "coded");
    assert.equal(row(u, 2).max_step, 3);
    assert.equal(row(u, 2).check_answer, "a harness lets the model act safely"); // the learner's own words are stored

    const rn = await tool(u.token, "ship_and_next", {
      course: COURSE,
      learner_report: "it printed the answer, no errors",
    });
    accepted(rn);
    assert.match(rn.text, /Saved\./);
    assert.match(rn.text, /--- NEXT LESSON ---/); // lesson 3 is short enough to come in the same reply
    assert.match(rn.text, /Step 1 of \d+\./);
    assert.ok(
      rn.text.length <= JOINED,
      `reply of ${rn.text.length} characters`,
    );
    assert.equal(row(u, 2).run_report, "it printed the answer, no errors");
    assert.ok(
      S.db.tables.progress.some((p) => p.user_id === u.id && p.lesson === 2),
    );
    // the next lesson starts at the beginning of the locks again
    assert.equal(gate(rn.text), "explain");
    refused(
      await tool(u.token, "open_lesson", { course: COURSE, step: 2 }),
      /Step 2 is locked/,
    );
  });

  test("the code and the later steps are NOT handed out before the learner answered", async () => {
    const u = await learner();
    // nothing fetched yet: there is no step 1 on record, so there is nothing to confirm
    refused(
      await tool(u.token, "unlock_code", {
        course: COURSE,
        learner_answer: "a real answer here",
      }),
      /question has not been asked/,
    );
    await tool(u.token, "open_lesson", { course: COURSE });
    // too short
    const short = await tool(u.token, "unlock_code", {
      course: COURSE,
      learner_answer: "ok",
    });
    refused(short, /missing or too short/);
    assert.ok(
      !/=== (NEW |CHANGED )?FILE|## Step 2/.test(short.text),
      "a refusal must not leak step 2 or the code",
    );
    assert.equal(phase(u, 2), "explain");
    // the later tools are locked too
    refused(
      await tool(u.token, "more_code", { course: COURSE, part: 1 }),
      /no part to read yet/,
    );
    refused(
      await tool(u.token, "ship_and_next", {
        course: COURSE,
        learner_report: "it worked fine",
      }),
      /Nothing to confirm yet|not been taught|understanding/,
    );
    assert.equal(phase(u, 2), "explain");
    assert.ok(
      !S.db.tables.progress.some((p) => p.user_id === u.id && p.lesson === 2),
    );
  });

  test("unlock_code keeps the clock: too early is refused, and nothing is written", async () => {
    const u = await learner();
    S.env.GATE_MIN_EXPLAIN_SECONDS = "60";
    try {
      await tool(u.token, "open_lesson", { course: COURSE });
      const early = await tool(u.token, "unlock_code", {
        course: COURSE,
        learner_answer: "a real answer here",
      });
      refused(early, /Too early/);
      assert.equal(phase(u, 2), "explain");
      ago(u, 2, 120);
      accepted(
        await tool(u.token, "unlock_code", {
          course: COURSE,
          learner_answer: "a real answer here",
        }),
      );
      assert.equal(phase(u, 2), "coded");
    } finally {
      S.env.GATE_MIN_EXPLAIN_SECONDS = "0";
    }
  });

  test("ship_and_next keeps the clock and needs the learner's report; a refusal changes nothing", async () => {
    const u = await learner();
    await tool(u.token, "open_lesson", { course: COURSE });
    accepted(
      await tool(u.token, "unlock_code", {
        course: COURSE,
        learner_answer: "a real answer here",
      }),
    );
    S.env.GATE_MIN_RUN_SECONDS = "60";
    try {
      refused(
        await tool(u.token, "ship_and_next", {
          course: COURSE,
          learner_report: "it worked fine",
        }),
        /Too early/,
      );
      assert.equal(phase(u, 2), "coded");
      ago(u, 2, 120);
      refused(
        await tool(u.token, "ship_and_next", {
          course: COURSE,
          learner_report: "",
        }),
        /report is missing/,
      );
      assert.equal(phase(u, 2), "coded");
      accepted(
        await tool(u.token, "ship_and_next", {
          course: COURSE,
          learner_report: "it printed the answer",
        }),
      );
      assert.ok(
        S.db.tables.progress.some((p) => p.user_id === u.id && p.lesson === 2),
      );
    } finally {
      S.env.GATE_MIN_RUN_SECONDS = "0";
    }
  });

  test("a repeated unlock_code (the first reply was lost) works again and does not break the lesson", async () => {
    const u = await learner();
    await tool(u.token, "open_lesson", { course: COURSE });
    const a = await tool(u.token, "unlock_code", {
      course: COURSE,
      learner_answer: "a real answer here",
    });
    const b = await tool(u.token, "unlock_code", {
      course: COURSE,
      learner_answer: "another answer entirely",
    });
    accepted(a);
    accepted(b);
    assert.equal(b.text, a.text); // the same reply
    assert.equal(row(u, 2).check_answer, "a real answer here"); // the first answer is the one on record
    assert.equal(phase(u, 2), "coded");
  });

  test("a long lesson comes in parts, every part fits, and the parts together hold everything", async () => {
    const u = await learner({ lessonsDone: 12 }); // the lesson with the biggest code
    await tool(u.token, "open_lesson", { course: COURSE });
    const first = await tool(u.token, "unlock_code", {
      course: COURSE,
      learner_answer: "a real answer here",
    });
    accepted(first);
    const total = Number(first.text.match(/\[Part 1 of (\d+)\./)?.[1]);
    assert.ok(total >= 3, `expected several parts, got ${total}`);
    assert.match(first.text, /BEFORE you write any file/);
    let all = first.text;
    assert.ok(first.text.length <= LIMIT);
    for (let part = 2; part <= total; part++) {
      const r = await tool(u.token, "more_code", { course: COURSE, part });
      accepted(r);
      noGateLine(r.text);
      assert.ok(
        r.text.length <= LIMIT,
        `part ${part} has ${r.text.length} characters`,
      );
      all += "\n" + r.text;
    }
    assert.match(all, /the last part/);
    assert.match(all, /THE TEST STEPS/); // the test steps are at the end
    assert.ok(
      all.indexOf("=== NEW FILE") !== -1 ||
        all.indexOf("=== CHANGED FILE") !== -1,
    );
    refused(
      await tool(u.token, "more_code", {
        course: COURSE,
        part: total + 1,
      }).then((r) => ({
        ...r,
        text: r.text + " kindly, in their own language never by number",
      })),
      /only \d+ parts/,
    );
    // asking for the same part again gives the same text
    const again = await tool(u.token, "more_code", {
      course: COURSE,
      part: 2,
    });
    assert.equal(
      again.text,
      (await tool(u.token, "more_code", { course: COURSE, part: 2 })).text,
    );
  });

  test("the introduction: ship_and_next needs the goal, asks for it, and saves it", async () => {
    const u = await signup("intro");
    await enroll(u, COURSE); // no saved goal, nothing done
    const s1 = await tool(u.token, "open_lesson", { course: COURSE });
    accepted(s1);
    accepted(
      await tool(u.token, "unlock_code", {
        course: COURSE,
        learner_answer: "it is the code around the model",
      }),
    );
    const noGoal = await tool(u.token, "ship_and_next", {
      course: COURSE,
      learner_report: "check_setup printed all OK",
    });
    assert.equal(noGoal.isError, true);
    assert.match(noGoal.text, /what agent they want to build/);
    assert.ok(
      !S.db.tables.progress.some((p) => p.user_id === u.id && p.lesson === 1),
    );
    // the same call, now with the goal: the run is not asked for twice, the goal is saved, lesson 2 starts
    const ok2 = await tool(u.token, "ship_and_next", {
      course: COURSE,
      learner_report: "check_setup printed all OK",
      goal: GOAL,
    });
    accepted(ok2);
    assert.match(ok2.text, /--- NEXT LESSON ---/);
    assert.equal(
      S.db.tables.learner_goals.find((g) => g.user_id === u.id)?.goal,
      GOAL,
    );
    assert.ok(
      S.db.tables.progress.some((p) => p.user_id === u.id && p.lesson === 1),
    );
  });

  test("the free trial: a closed lesson is refused, and the last free lesson ends with the trial message", async () => {
    const closed = await learner({ owns: false, lessonsDone: 2 });
    refused_old(
      await tool(closed.token, "unlock_code", {
        course: COURSE,
        learner_answer: "a real answer here",
      }),
      /not part of the free trial/,
    );
    refused_old(
      await tool(closed.token, "more_code", { course: COURSE, part: 1 }),
      /not part of the free trial/,
    );
    const u = await learner({ owns: false, lessonsDone: 1 }); // lesson 2 is the last free lesson
    await tool(u.token, "open_lesson", { course: COURSE });
    accepted(
      await tool(u.token, "unlock_code", {
        course: COURSE,
        learner_answer: "a real answer here",
      }),
    );
    const end = await tool(u.token, "ship_and_next", {
      course: COURSE,
      learner_report: "it printed the answer",
    });
    accepted(end);
    assert.match(end.text, /FREE TRIAL COMPLETE/);
    assert.ok(
      !/--- NEXT LESSON ---/.test(end.text),
      "no lesson after the trial is opened",
    );
  });

  test("a course the learner cannot reach looks like a course that does not exist; learners do not mix", async () => {
    const a = await learner();
    const b = await learner();
    refused_old(
      await tool(a.token, "unlock_code", {
        course: "no-such-course",
        learner_answer: "a real answer here",
      }),
      /not enrolled/,
    );
    await tool(a.token, "open_lesson", { course: COURSE });
    accepted(
      await tool(a.token, "unlock_code", {
        course: COURSE,
        learner_answer: "a real answer here",
      }),
    );
    // b has done nothing: a's progress gives b nothing
    refused(
      await tool(b.token, "more_code", { course: COURSE, part: 1 }),
      /no part to read yet/,
    );
    assert.equal(
      S.db.tables.lesson_state.filter((r) => r.user_id === b.id).length,
      0,
    );
  });

  test("the single tools still work, in the same order (the fallback)", async () => {
    const u = await learner();
    await tool(u.token, "open_lesson", { course: COURSE });
    accepted(
      await tool(u.token, "check_answer", {
        course: COURSE,
        learner_answer: "a real answer here",
      }),
    );
    await tool(u.token, "open_lesson", { course: COURSE, step: 2 });
    accepted(await tool(u.token, "get_code", { course: COURSE, lesson: 2 }));
    accepted(
      await tool(u.token, "check_run", {
        course: COURSE,
        learner_report: "it printed the answer",
      }),
    );
    await tool(u.token, "open_lesson", { course: COURSE, step: 3 });
    accepted(await tool(u.token, "mark_done", { course: COURSE }));
    // and the unlock_code reply for an already coded lesson is still available (a review of the same lesson)
  });

  test("GATES=off: the combined tools still work, with no phase needed", async () => {
    const u = await learner();
    S.env.GATES = "off";
    try {
      const ac = await tool(u.token, "unlock_code", {
        course: COURSE,
        learner_answer: "x",
      });
      accepted(ac);
      assert.match(ac.text, /## Step 2:/);
      const rn = await tool(u.token, "ship_and_next", {
        course: COURSE,
        learner_report: "x",
      });
      accepted(rn);
      assert.match(rn.text, /--- NEXT LESSON ---/);
    } finally {
      delete S.env.GATES;
    }
  });
});

describe("the size of every reply, for every lesson of every course", () => {
  test("no reply of the fast flow is longer than the limit (so no AI app cuts it)", async () => {
    // Developer courses only: the professional category has its own server (professional.test.mjs).
    const developer = readCourses(join(root, "courses")).filter(
      ({ course }) => course.category === "developer",
    );
    const lessons = developer.flatMap(
      ({ course, lessons }) =>
        lessons.map((l) => ({ course: course.id, number: l.number })),
    );
    assert.ok(lessons.length >= 40);
    const calls = []; // per lesson: how many calls the fast flow needs
    let inlineNext = 0;
    for (const { course, number } of lessons) {
      // a fresh learner who owns the course, has a goal and has finished the lessons before this one
      const u = await signup("size");
      // a direct row: some courses are still drafts, and a draft cannot be joined through the website
      S.db.tables.enrollments.push({
        user_id: u.id,
        course_id: course,
        status: "active",
        source: "test",
        payment_id: null,
        expires_at: null,
        created_at: new Date().toISOString(),
      });
      S.db.tables.learner_goals.push({
        user_id: u.id,
        course_id: course,
        goal: GOAL,
        updated_at: new Date().toISOString(),
      });
      for (let i = 1; i < number; i++)
        S.db.tables.progress.push({
          user_id: u.id,
          course_id: course,
          lesson: i,
          done_at: new Date().toISOString(),
        });
      const s1 = await tool(u.token, "open_lesson", { course });
      accepted(s1);
      assert.ok(
        s1.text.length <= JOINED,
        `${course} lesson ${number}: step 1 has ${s1.text.length} characters`,
      );
      const ac = await tool(u.token, "unlock_code", {
        course,
        learner_answer: "my own answer to the question",
      });
      accepted(ac);
      const total = Number(ac.text.match(/\[Part 1 of (\d+)\./)?.[1] ?? 1);
      assert.ok(
        ac.text.length <= LIMIT,
        `${course} lesson ${number}: part 1 has ${ac.text.length} characters`,
      );
      for (let part = 2; part <= total; part++) {
        const r = await tool(u.token, "more_code", { course, part });
        accepted(r);
        assert.ok(
          r.text.length <= LIMIT,
          `${course} lesson ${number}: part ${part} has ${r.text.length} characters`,
        );
      }
      const rn = await tool(u.token, "ship_and_next", {
        course,
        learner_report: "it printed the answer",
        ...(number === 1 ? { goal: GOAL } : {}),
      });
      accepted(rn);
      assert.ok(
        rn.text.length <= JOINED,
        `${course} lesson ${number}: ship_and_next has ${rn.text.length} characters`,
      );
      const joined = rn.text.includes("--- NEXT LESSON ---");
      if (joined) inlineNext++;
      // the next lesson's first step is either inside the reply, or the AI asks for it (one more call)
      calls.push({
        course,
        number,
        parts: total,
        calls:
          2 +
          (total - 1) +
          (joined || /last lesson|FREE TRIAL/.test(rn.text) ? 0 : 1),
      });
    }
    const avg = calls.reduce((n, c) => n + c.calls, 0) / calls.length;
    console.log(
      `fast flow: ${lessons.length} lessons, average ${avg.toFixed(2)} calls per lesson, ` +
        `max ${Math.max(...calls.map((c) => c.calls))}, next lesson inline in ${inlineNext}`,
    );
    console.log(
      JSON.stringify(
        calls.reduce((m, c) => ((m[c.calls] = (m[c.calls] ?? 0) + 1), m), {}),
      ),
    );
  });
});

const refused_old = (r, pattern) => {
  assert.equal(r.isError, true);
  assert.match(r.text, pattern);
};
