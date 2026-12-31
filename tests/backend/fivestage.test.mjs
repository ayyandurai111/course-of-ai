// The question-led flow (server/fiveStage.ts, next_stage): real server code, real course files, in-memory database.
//   node --test tests/backend/fivestage.test.mjs
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";
import {
  isFiveStage,
  isOverview,
  FIVE_STAGE_BRIEF,
  FIVE_STAGE_GUIDE,
} from "../../server/fiveStage.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const COURSE = "ai-harness-engineering";
let S, base;

before(async () => {
  S = await startServer();
  base = S.url;
  Object.assign(S.env, {
    GATES: "on",
    GATE_MIN_EXPLAIN_SECONDS: "0",
    GATE_MIN_RUN_SECONDS: "0",
  });
  for (const { course, lessons } of readCourses(join(root, "courses"))) {
    await S.db.from("courses").upsert(course);
    for (const l of lessons) await S.db.from("lessons").upsert(l);
  }
});
after(() => S.close?.());

let n = 0;
async function learner(owns = true) {
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    body: JSON.stringify({
      email: `five${++n}@example.com`,
      password: "password123",
    }),
  });
  const { token, user } = await r.json();
  if (owns)
    await S.db.from("enrollments").upsert({
      user_id: user.id,
      course_id: COURSE,
      status: "active",
      source: "free",
    });
  return { token, id: user.id };
}
async function tool(u, name, args = {}) {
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
      method: "tools/call",
      params: { name, arguments: { course: COURSE, ...args } },
    }),
  });
  const body = await r.json();
  return {
    text: body.result.content[0].text,
    isError: !!body.result.isError,
  };
}
const next = (u, learner_reply = "my reply") =>
  tool(u, "next_stage", { learner_reply });
// lesson 1 is a one-step overview: finish it, so a test starts at the first four-stage lesson
async function pastOverview(u) {
  await tool(u, "open_lesson");
  await next(u, "ready");
  return u;
}
const done = (u) =>
  S.db.tables.progress.filter((r) => r.user_id === u.id).map((r) => r.lesson);

describe("question-led lessons", () => {
  test("the introduction is one overview step, then lesson 2 opens", async () => {
    const u = await learner();
    const r = await tool(u, "open_lesson");
    assert.match(r.text, /Course overview/);
    assert.match(r.text, /What you will study/);
    assert.match((await next(u, "ready")).text, /Stage 1 of 4: Problem/);
    assert.deepEqual(done(u), [1]);
  });

  test("a learner who was midway in the old introduction gets the overview", async () => {
    const u = await learner();
    await S.db.from("lesson_state").upsert({
      user_id: u.id,
      course_id: COURSE,
      lesson: 1,
      last_step: 3,
      total_steps: 4,
      max_step: 3,
      phase: "explain",
      phase_at: "2000-01-01T00:00:00.000Z",
    });
    const r = await tool(u, "open_lesson");
    assert.equal(r.isError, false, r.text);
    assert.match(r.text, /Course overview/);
    assert.match((await next(u, "ready")).text, /Stage 1 of 4: Problem/);
  });

  test("one stage at a time, then the lesson is saved and the next one opens, with no goal needed", async () => {
    const u = await learner();
    const guide = (await tool(u, "my_courses")).text;
    assert.match(guide, /\[question-led\]/);
    assert.doesNotMatch(guide, /NOT SET YET/);
    await pastOverview(u);
    let r = await tool(u, "open_lesson");
    assert.match(r.text, /Stage 1 of 4: Problem/);
    assert.doesNotMatch(r.text, /## Concept/);
    assert.equal((await tool(u, "open_lesson", { step: 2 })).isError, true);
    for (const stage of ["Concept", "Code", "Wrap"]) {
      r = await next(u);
      assert.match(r.text, new RegExp(`## ${stage}`));
      assert.deepEqual(done(u), [1]);
    }
    r = await next(u, "because the harness acts");
    assert.match(r.text, /NEXT LESSON/);
    assert.match(r.text, /The Agent Loop/);
    assert.deepEqual(done(u), [1, 2]);
  });

  test("an empty reply or an early call does not move on", async () => {
    const u = await learner();
    await pastOverview(u);
    assert.equal((await next(u, "  ")).isError, true);
    S.env.GATE_MIN_EXPLAIN_SECONDS = "20";
    try {
      assert.match((await next(u)).text, /Too early/);
    } finally {
      S.env.GATE_MIN_EXPLAIN_SECONDS = "0";
    }
    assert.match((await next(u, "B")).text, /## Concept/);
  });

  test("a new session resumes the stage, and a row from the older flow starts at stage 1", async () => {
    const u = await learner();
    await pastOverview(u);
    await next(u);
    await next(u);
    assert.match((await tool(u, "open_lesson")).text, /Stage 3 of 4: Code/);
    const old = await pastOverview(await learner());
    await S.db.from("lesson_state").upsert({
      user_id: old.id,
      course_id: COURSE,
      lesson: 2,
      last_step: 3,
      total_steps: 3,
      max_step: 3,
      phase: "coded",
    });
    assert.match((await tool(old, "open_lesson")).text, /Stage 1 of 4/);
  });

  test("the free trial still ends after lesson 2", async () => {
    const u = await learner(false);
    let r;
    for (let lesson = 1; lesson <= 2; lesson++) {
      if (lesson === 1) await tool(u, "open_lesson");
      for (let i = 0; i < (lesson === 1 ? 1 : 4); i++) r = await next(u);
    }
    assert.match(r.text, /FREE TRIAL COMPLETE/);
    assert.equal((await next(u)).isError, true);
    assert.deepEqual(done(u), [1, 2]);
  });
});

describe("the LangChain course in my_courses", () => {
  test("is question-led, needs no goal and sends only the question-led guide", async () => {
    const u = await learner(false);
    S.db.tables.enrollments.push({
      user_id: u.id,
      course_id: "langchain",
      status: "active",
      source: "test",
      payment_id: null,
      expires_at: null,
      created_at: new Date().toISOString(),
    });
    for (const brief of [false, true]) {
      const { text } = await tool(u, "my_courses", { brief });
      assert.match(text, /- langchain: LangChain Agents/);
      assert.doesNotMatch(text, /NOT SET YET/);
      assert.ok(text.includes(brief ? FIVE_STAGE_BRIEF : FIVE_STAGE_GUIDE));
    }
    const first = await tool(u, "open_lesson", { course: "langchain" });
    assert.match(first.text, /Course overview/);
  });
});

describe("every converted lesson, through the real server", () => {
  test("serves four stages one at a time and saves the lesson", async () => {
    const all = readCourses(join(root, "courses"));
    let checked = 0;
    for (const { course, lessons } of all) {
      if (course.category !== "developer") continue;
      for (const l of lessons) {
        if (!isFiveStage(l.header) || isOverview(l.header)) continue;
        const u = await learner(false);
        // a direct row: a draft course cannot be joined through the website
        S.db.tables.enrollments.push({
          user_id: u.id,
          course_id: course.id,
          status: "active",
          source: "test",
          payment_id: null,
          expires_at: null,
          created_at: new Date().toISOString(),
        });
        for (let i = 1; i < l.number; i++)
          await S.db.from("progress").upsert({
            user_id: u.id,
            course_id: course.id,
            lesson: i,
            done_at: new Date().toISOString(),
          });
        const where = `${course.id} lesson ${l.number}`;
        let r = await tool(u, "open_lesson", { course: course.id });
        for (let stage = 1; stage <= 4; stage++) {
          assert.equal(r.isError, false, `${where}: ${r.text}`);
          assert.match(r.text, new RegExp(`Stage ${stage} of 4`), where);
          assert.ok(r.text.length < 12000, `${where}: reply too long`);
          if (stage < 4) {
            assert.ok(!r.text.includes(l.steps[stage]), `${where}: leaked`);
            r = await tool(u, "next_stage", {
              course: course.id,
              learner_reply: "my own reply",
            });
          }
        }
        r = await tool(u, "next_stage", {
          course: course.id,
          learner_reply: "because of the loop",
        });
        assert.equal(r.isError, false, `${where}: ${r.text}`);
        assert.ok(done(u).includes(l.number), `${where}: not saved`);
        checked++;
      }
    }
    assert.equal(checked, 16 + 26 + 7 + 7 + 22);
  });
});

describe("access and safety", () => {
  const list = async (u) => {
    const r = await fetch(base + "/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        authorization: `Bearer ${u.token}`,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    return (await r.json()).result.tools.map((t) => t.name).sort();
  };

  test("only the four question-led tools exist", async () => {
    assert.deepEqual(await list(await learner()), [
      "my_courses",
      "next_stage",
      "open_lesson",
      "roadmap",
    ]);
  });

  test("an unknown course and one you cannot reach give the same answer", async () => {
    const u = await learner(false);
    await S.db
      .from("courses")
      .upsert({ id: "hidden-draft", title: "Hidden", published: false });
    const a = await tool(u, "open_lesson", { course: "hidden-draft" });
    const b = await tool(u, "open_lesson", { course: "no-such-course" });
    assert.equal(a.isError, true);
    assert.equal(a.text.replace("hidden-draft", "no-such-course"), b.text);
  });

  test("lessons open in order and the free trial stops after lesson 2", async () => {
    await S.db.from("courses").upsert({
      ...readCourses(join(root, "courses")).find((c) => c.course.id === COURSE)
        .course,
      published: true,
    });
    const u = await learner(false);
    assert.equal((await tool(u, "open_lesson", { lesson: 2 })).isError, true);
    assert.equal((await tool(u, "open_lesson", { lesson: 3 })).isError, true);
    for (const lesson of [1, 2]) {
      await tool(u, "open_lesson");
      let r;
      for (let i = 0; i < (lesson === 1 ? 1 : 4); i++) r = await next(u);
      assert.equal(r.isError, false, r.text);
      assert.ok(done(u).includes(lesson));
      if (lesson === 2) assert.match(r.text, /FREE TRIAL COMPLETE/);
    }
    assert.match(
      (await tool(u, "open_lesson", { lesson: 3 })).text,
      /not part of the free trial/,
    );
  });

  test("learners never see each other's place, even in parallel", async () => {
    const [a, b] = [
      await pastOverview(await learner()),
      await pastOverview(await learner()),
    ];
    await tool(a, "open_lesson");
    await next(a);
    const [ra, rb] = await Promise.all([
      tool(a, "open_lesson"),
      tool(b, "open_lesson"),
    ]);
    assert.match(ra.text, /Stage 2 of 4/);
    assert.match(rb.text, /Stage 1 of 4/);
    assert.match((await tool(a, "my_courses")).text, /stage 2 of 4/);
    assert.doesNotMatch((await tool(b, "my_courses")).text, /stage 2 of 4/);
  });
});
