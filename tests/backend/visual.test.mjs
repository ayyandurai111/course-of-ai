// Visual lessons (migration 0011, server/access.ts, server/visual.ts, scripts/lib/visual.mjs): the REAL code against real SQLite.
// Run: npm run test:visual
import { test, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { setEnv } from "../../server/env.ts";
import {
  visualList,
  visualOpen,
  visualResult,
  VisualError,
  handleVisualAction,
} from "../../server/visual.ts";
import { loadAccess, lessonAccess } from "../../server/access.ts";
import { lessonSql } from "../../scripts/lib/sql.mjs";
import { checkVisual } from "../../scripts/lib/visual.mjs";

const root = new URL("../../", import.meta.url).pathname;
const mig = (n) => readFileSync(join(root, "migrations", n), "utf8");
const MIGRATIONS = readdirSync(join(root, "migrations"))
  .filter((f) => f.endsWith(".sql"))
  .sort();

const user = (id, email = `${id}@example.com`) => ({
  id,
  email,
  emailConfirmed: true,
  createdAt: null,
  lastSignInAt: null,
  providers: ["google"],
});
const OWNER = user("u-owner");
const TRIAL = user("u-trial");
const ADMIN = user("u-admin", "admin@example.com");

// A small visual lesson with 2 quiz questions.
const VIS = (t) => ({
  t,
  sub: "s",
  min: 1,
  ml: ["a", "b", "c"],
  learn: ["x", "y", "z"],
  N: {},
  E: {},
  S: [],
  Q: [
    { q: "1?", o: ["a", "b"], ok: 0, why: "w" },
    { q: "2?", o: ["a", "b"], ok: 1, why: "w" },
  ],
});

let d1;
const run = (sql) => d1.sqlite.exec(sql);
const get = (sql, ...a) => d1.sqlite.prepare(sql).get(...a);
const all = (sql, ...a) => d1.sqlite.prepare(sql).all(...a);
const lesson = (n, visual) => ({
  course_id: "c1",
  number: n,
  title: `Lesson ${n}`,
  header: "# h",
  steps: ["a", "b"],
  files: {},
  visual: visual ? JSON.stringify(visual) : null,
});
const put = (l) => run(lessonSql(l));

beforeEach(() => {
  d1 = createD1();
  for (const f of MIGRATIONS) run(mig(f));
  run(`INSERT INTO users (id, email) VALUES ('u-owner','o@e.com'), ('u-trial','t@e.com'), ('u-admin','admin@example.com'), ('u-none','n@e.com');
       INSERT INTO courses (id, title, published) VALUES ('c1','Course one',1), ('hidden','Hidden course',0);
       INSERT INTO enrollments (user_id, course_id) VALUES ('u-owner','c1');`);
  setEnv({ DB: d1, ADMIN_EMAILS: "admin@example.com" });
  for (const n of [1, 2, 3, 4]) put(lesson(n, n < 4 ? VIS(`v${n}`) : null));
});

// Finishing the quiz of a visual lesson (what opens the next one).
const quizDone = (user, ...lessons) =>
  lessons.forEach((n) =>
    run(
      `INSERT INTO visual_progress (user_id, course_id, lesson, score, total) VALUES ('${user}','c1',${n},2,2)`,
    ),
  );

const fails = async (p, status, reason) => {
  await assert.rejects(p, (e) => {
    assert.ok(e instanceof VisualError, String(e));
    assert.equal(e.status, status);
    if (reason) assert.equal(e.extra.reason, reason);
    assert.ok(!("visual" in e.extra), "a refusal must not carry the visual");
    return true;
  });
};

describe("migration 0011", () => {
  test("the visual is stored and has_visual is computed", () => {
    assert.equal(
      get("SELECT has_visual FROM lessons WHERE number = 1").has_visual,
      1,
    );
    assert.equal(
      get("SELECT has_visual FROM lessons WHERE number = 4").has_visual,
      0,
    );
  });
  test("adding a visual for the first time does not mark the lesson Updated", () => {
    const before = get(
      "SELECT content_updated_at FROM lessons WHERE number = 4",
    ).content_updated_at;
    run(
      `UPDATE lessons SET content_updated_at = '2020-01-01T00:00:00.000Z' WHERE number = 4`,
    );
    put(lesson(4, VIS("first")));
    assert.equal(
      get("SELECT content_updated_at c FROM lessons WHERE number = 4").c,
      "2020-01-01T00:00:00.000Z",
    );
    assert.ok(before);
  });
  test("changing an existing visual marks the lesson Updated, an unchanged one does not", () => {
    // (a lesson younger than 2 minutes is still being published, so its changes do not count: age them)
    run(
      `UPDATE lessons SET created_at = '2020-01-01T00:00:00.000Z', content_updated_at = '2020-01-01T00:00:00.000Z'`,
    );
    put(lesson(1, VIS("v1"))); // same again
    assert.equal(
      get("SELECT content_updated_at c FROM lessons WHERE number = 1").c,
      "2020-01-01T00:00:00.000Z",
    );
    put(lesson(1, VIS("changed")));
    assert.notEqual(
      get("SELECT content_updated_at c FROM lessons WHERE number = 1").c,
      "2020-01-01T00:00:00.000Z",
    );
  });
  test("publishing without a visual clears the column", () => {
    put(lesson(1, null));
    assert.equal(
      get("SELECT visual FROM lessons WHERE number = 1").visual,
      null,
    );
  });
  test("a lesson too big for one statement still stores its visual", () => {
    const l = lesson(2, VIS("big"));
    l.files = Object.fromEntries(
      Array.from({ length: 5 }, (_, i) => [`f${i}.txt`, "x".repeat(30_000)]),
    );
    put(l);
    assert.equal(
      JSON.parse(get("SELECT visual FROM lessons WHERE number = 2").visual).t,
      "big",
    );
  });
});

describe("access: the same rule as the MCP", () => {
  test("an owner opens lesson 1 once nothing else is done", async () => {
    const r = await visualOpen(OWNER, { course: "c1", lesson: 1 });
    assert.equal(r.visual.t, "v1");
  });
  test("a trial learner opens the free lessons and is stopped at the paid ones", async () => {
    quizDone("u-trial", 1);
    assert.equal(
      (await visualOpen(TRIAL, { course: "c1", lesson: 2 })).visual.t,
      "v2",
    );
    await fails(visualOpen(TRIAL, { course: "c1", lesson: 3 }), 403, "paid");
  });
  test("a stranger and an unpublished course look like a course that does not exist", async () => {
    await fails(
      visualOpen(user("u-none"), { course: "hidden", lesson: 1 }),
      404,
    );
    await fails(visualOpen(OWNER, { course: "nope", lesson: 1 }), 404);
    await fails(visualOpen(OWNER, { course: "../x", lesson: 1 }), 404);
  });
  test("an expired or revoked enrollment no longer opens a paid lesson", async () => {
    run(`UPDATE enrollments SET status = 'revoked'`);
    run(
      `INSERT INTO progress (user_id, course_id, lesson) VALUES ('u-owner','c1',1), ('u-owner','c1',2)`,
    );
    await fails(visualOpen(OWNER, { course: "c1", lesson: 3 }), 403, "paid");
  });
  test("an admin opens any lesson the order allows", async () => {
    assert.equal(
      (await visualOpen(ADMIN, { course: "c1", lesson: 1 })).visual.t,
      "v1",
    );
  });
  test("lessonAccess gives the same answers the MCP gives", async () => {
    const a = await loadAccess(TRIAL);
    assert.equal(lessonAccess(a, "c1", 2), "open");
    assert.equal(lessonAccess(a, "c1", 3), "paid_only");
    assert.equal(lessonAccess(a, "zzz", 1), "no_course");
  });
});

describe("order: visual lessons open by visual progress only", () => {
  test("the next one opens when the quiz before it is finished", async () => {
    await fails(visualOpen(OWNER, { course: "c1", lesson: 2 }), 403, "locked");
    await visualResult(OWNER, { course: "c1", lesson: 1, score: 2 });
    assert.equal(
      (await visualOpen(OWNER, { course: "c1", lesson: 2 })).visual.t,
      "v2",
    );
  });
  test("the AI teacher's progress opens nothing here", async () => {
    run(
      `INSERT INTO progress (user_id, course_id, lesson) VALUES ('u-owner','c1',1), ('u-owner','c1',2)`,
    );
    await fails(visualOpen(OWNER, { course: "c1", lesson: 2 }), 403, "locked");
  });
  test("a lesson already opened stays open", async () => {
    run(
      "INSERT INTO visual_state (user_id, course_id, lesson) VALUES ('u-owner','c1',3)",
    );
    assert.equal(
      (await visualOpen(OWNER, { course: "c1", lesson: 3 })).visual.t,
      "v3",
    );
  });
  test("a lesson without a visual says so", async () => {
    await fails(visualOpen(OWNER, { course: "c1", lesson: 4 }), 404);
  });
});

describe("the list", () => {
  test("it says what is open and why not, and never carries the visual text", async () => {
    const r = await visualList(TRIAL, { course: "c1" });
    assert.deepEqual(
      r.lessons.map((l) => [l.number, l.open, l.reason, l.hasVisual]),
      [
        [1, true, null, true],
        [2, false, "locked", true], // free, but lesson 1 is not done yet
        [3, false, "paid", true],
        [4, false, "paid", false],
      ],
    );
    assert.ok(
      !JSON.stringify(r).includes('"S":'),
      "the list must not carry the visual",
    );
  });
});

describe("results", () => {
  const done = () =>
    run(
      `INSERT INTO progress (user_id, course_id, lesson) VALUES ('u-owner','c1',1)`,
    );
  test("the best score is kept and the total comes from the server", async () => {
    assert.deepEqual(
      await visualResult(OWNER, {
        course: "c1",
        lesson: 1,
        score: 1,
        total: 99,
      }),
      { score: 1, total: 2 },
    );
    assert.deepEqual(
      await visualResult(OWNER, { course: "c1", lesson: 1, score: 2 }),
      { score: 2, total: 2 },
    );
    assert.deepEqual(
      await visualResult(OWNER, { course: "c1", lesson: 1, score: 0 }),
      { score: 2, total: 2 },
    );
  });
  test("a score is clamped, and a non-number is refused", async () => {
    assert.equal(
      (await visualResult(OWNER, { course: "c1", lesson: 1, score: 50 })).score,
      2,
    );
    assert.equal(
      (await visualResult(OWNER, { course: "c1", lesson: 1, score: -5 })).score,
      2,
    ); // best kept
    await fails(
      visualResult(OWNER, { course: "c1", lesson: 1, score: "2" }),
      400,
    );
    await fails(
      visualResult(OWNER, { course: "c1", lesson: 1, score: 1.5 }),
      400,
    );
  });
  test("a result cannot be saved for a lesson that is closed", async () => {
    await fails(
      visualResult(OWNER, { course: "c1", lesson: 3, score: 2 }),
      403,
      "locked",
    );
    await fails(
      visualResult(TRIAL, { course: "c1", lesson: 3, score: 2 }),
      403,
      "paid",
    );
    assert.equal(all("SELECT * FROM visual_progress").length, 0);
  });
  test("a visual never finishes a lesson and never touches the MCP locks", async () => {
    await visualResult(OWNER, { course: "c1", lesson: 1, score: 2 });
    assert.equal(all("SELECT * FROM progress").length, 0);
    assert.equal(all("SELECT * FROM lesson_state").length, 0);
    done();
  });
  test("deleting a lesson removes its results", async () => {
    await visualResult(OWNER, { course: "c1", lesson: 1, score: 2 });
    run("PRAGMA foreign_keys = ON; DELETE FROM lessons WHERE number = 1");
    assert.equal(all("SELECT * FROM visual_progress").length, 0);
  });
});

describe("courses:check rules for visual.json", () => {
  const dir = join(root, "courses", "rag-systems", "lesson-01-introduction");
  const md = readFileSync(join(dir, "lesson.md"), "utf8");
  const good = readFileSync(join(dir, "visual.json"), "utf8");
  const mutate = (fn) => {
    const v = JSON.parse(good);
    fn(v);
    return JSON.stringify(v);
  };
  test("a real visual passes", () => assert.ok(checkVisual(good, md, "x")));
  test("a quote that is not in the lesson is refused", () =>
    assert.throws(
      () =>
        checkVisual(
          mutate((v) => (v.S[0].src = "this sentence is not in the lesson")),
          md,
          "x",
        ),
      /src/,
    ));
  test("a number that is not in the lesson is refused", () =>
    assert.throws(
      () =>
        checkVisual(
          mutate((v) => (v.S[0].p = "It takes 777 days.")),
          md,
          "x",
        ),
      /777/,
    ));
  test("an unknown icon is refused", () =>
    assert.throws(
      () =>
        checkVisual(
          mutate((v) => (v.N[Object.keys(v.N)[0]][2] = "nope")),
          md,
          "x",
        ),
      /icon/,
    ));
  test("a dot that moves against its line is refused", () =>
    assert.throws(() => {
      const v = JSON.parse(good);
      const i = v.S.findIndex((s) => s.pk && s.pk[0] !== s.pk[1]);
      v.S[i].pk = [v.S[i].pk[1], v.S[i].pk[0]];
      checkVisual(JSON.stringify(v), md, "x");
    }, /dot/));
  test("broken JSON is refused with a clear message", () =>
    assert.throws(() => checkVisual("{", md, "x"), /not valid JSON/));
});

describe("continue where you stopped", () => {
  const STEPS = { ...VIS("steps"), S: [{}, {}, {}] };
  const place = (lesson, step, reached) =>
    handleVisualAction(OWNER, {
      action: "visual_position",
      course: "c1",
      lesson,
      step,
      reached,
    });
  const list = () => visualList(OWNER, { course: "c1" });
  const open = (lesson) => visualOpen(OWNER, { course: "c1", lesson });

  beforeEach(() => {
    run("DELETE FROM lessons");
    for (const n of [1, 2]) put(lesson(n, STEPS));
  });

  test("a first visit has no place", async () => {
    assert.equal((await list()).last, null);
    assert.equal((await open(1)).position, null);
  });

  test("the step is saved and given back, and the furthest step is kept", async () => {
    await place(1, 3, 3);
    await place(1, 2);
    assert.deepEqual((await open(1)).position, { step: 2, reached: 3 });
    assert.deepEqual((await list()).last, { lesson: 1, step: 2, total: 3 });
  });

  test("a finished lesson continues with the next one", async () => {
    await place(1, 3, 3);
    await handleVisualAction(OWNER, {
      action: "visual_result",
      course: "c1",
      lesson: 1,
      score: 2,
    });
    assert.equal((await list()).last.lesson, 2);
  });

  test("it never touches the AI teacher's place, and clamps the step", async () => {
    quizDone("u-owner", 1);
    assert.deepEqual(await place(2, 99), { step: 3, reached: 3 });
    assert.equal(all("SELECT * FROM lesson_state").length, 0);
    assert.equal(all("SELECT * FROM progress").length, 0);
  });

  test("a closed lesson saves nothing", async () => {
    await fails(place(2, 2), 403, "locked");
    assert.equal(all("SELECT * FROM visual_state").length, 0);
  });
});

describe("courses:check rules for the machine-learning picture (viz)", () => {
  const dir = join(root, "courses", "rag-systems", "lesson-01-introduction");
  const md = readFileSync(join(dir, "lesson.md"), "utf8");
  const good = readFileSync(join(dir, "visual.json"), "utf8");
  const withViz = (viz) => {
    const v = JSON.parse(good);
    v.S[0].viz = viz;
    return JSON.stringify(v);
  };
  const OK = {
    flow: { k: "flow", items: ["input", "model", "prediction"] },
    scatter: {
      k: "scatter",
      xl: "size",
      yl: "price",
      x: [4, 26],
      y: [0, 100],
      pts: [
        [6, 30],
        [9, 30],
      ],
      test: [[7.5, 28]],
      lines: [
        {
          p: [
            [5, 20],
            [26, 80],
          ],
          c: "good",
          from: [
            [5, 50],
            [26, 50],
          ],
        },
      ],
      bars: { p: [[6, 30, 27.6]], c: "bad" },
      note: "good fit",
    },
    bars: {
      k: "bars",
      rows: [
        {
          l: "Good fit",
          v: [
            { n: "train", v: 21.3, c: "act" },
            { n: "test", v: 17.6, c: "pred" },
          ],
        },
      ],
    },
    table: {
      k: "table",
      tables: [
        {
          title: "Train",
          cols: ["i", "y"],
          rows: [
            ["1", "30"],
            ["2", "30"],
          ],
          foot: "n = 2",
        },
      ],
    },
    cards: {
      k: "cards",
      items: [
        { h: "Underfit", l: ["Train high"], a: "more complex", c: "org" },
        { h: "Good", l: ["Both low"], a: "use it", c: "blue" },
      ],
    },
    formula: {
      k: "formula",
      rows: [
        { lhs: "MSE", rhs: "(1/n) × Σ (yᵢ − ŷᵢ)²", note: "i = train houses" },
      ],
    },
    symbols: {
      k: "symbols",
      items: [{ s: "y", n: "actual value", d: "House 1 has y = 30" }],
    },
  };
  for (const [k, viz] of Object.entries(OK))
    test(`a ${k} picture passes`, () =>
      assert.ok(checkVisual(withViz(viz), md, "x")));
  test("an unknown picture kind is refused", () =>
    assert.throws(
      () => checkVisual(withViz({ k: "pie" }), md, "x"),
      /unknown picture kind/,
    ));
  test("a point that is not a number is refused", () =>
    assert.throws(
      () => checkVisual(withViz({ ...OK.scatter, pts: [[6, "a"]] }), md, "x"),
      /points are/,
    ));
  test("a table row with the wrong number of values is refused", () =>
    assert.throws(
      () =>
        checkVisual(
          withViz({
            k: "table",
            tables: [{ title: "T", cols: ["i", "y"], rows: [["1"]] }],
          }),
          md,
          "x",
        ),
      /one value for each column/,
    ));
  test("a moving line must keep its number of points", () =>
    assert.throws(
      () =>
        checkVisual(
          withViz({
            ...OK.scatter,
            lines: [
              {
                p: [
                  [5, 20],
                  [26, 80],
                ],
                c: "good",
                from: [[5, 50]],
              },
            ],
          }),
          md,
          "x",
        ),
      /as many points/,
    ));
});
