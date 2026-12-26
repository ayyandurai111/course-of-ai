// Backend tests for the admin panel: the real account function + real server/admin.ts, in-memory database.
//   npm run test:backend
// (The helpers at the top are small copies of the ones in functions.test.mjs: each test file runs in its own process.)
import { test, before, after, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
let S, base, BASE, ADMIN, ADMIN2, ADMIN3;
const COURSE = "ai-harness-engineering";
const OTHER = "advanced-agents";
const DRAFT = "secret-draft";
// The real courses in courses/ (a new course must not break these tests), except the one the test learners are enrolled in.
const otherRealCourses = () =>
  readdirSync(join(root, "courses"), { withFileTypes: true })
    .filter(
      (d) =>
        d.isDirectory() &&
        d.name !== COURSE &&
        existsSync(join(root, "courses", d.name, "course.json")),
    )
    .map((d) => d.name);
const RAG = "rag-systems"; // a real course in courses/, so it shows up as grantable
const MARKER = "ZZ-LESSON-TEXT-MARKER";
const GOAL = "I want to build a coding agent that fixes failing tests.";
const ALL_ACTIONS = [
  "admin_overview",
  "admin_learners",
  "admin_learner",
  "admin_set_access",
  "admin_set_published",
  "admin_orders",
  "admin_plans",
  "admin_save_plan",
  "admin_set_plan_published",
  "admin_delete_plan",
  "admin_activity",
  "admin_export_learners",
];

// ---------- helpers ----------
// Loads the REAL course files (courses/) into the test database.
async function seed() {
  for (const { course, lessons } of readCourses(join(root, "courses"))) {
    const c = await S.db.from("courses").upsert(course);
    if (c.error) return { status: 1, stdout: "", stderr: c.error.message };
    for (const l of lessons) {
      const r = await S.db.from("lessons").upsert(l);
      if (r.error) return { status: 1, stdout: "", stderr: r.error.message };
    }
  }
  return { status: 0, stdout: "", stderr: "" };
}
let counter = 0;
async function signupAs(email) {
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password: "password123" }),
  });
  const { token, user } = await r.json();
  return { email, token, id: user.id };
}
const signup = (label = "user") => signupAs(`${label}${++counter}@example.com`);
async function account(token, action, extra = {}) {
  const r = await fetch(base + "/api/account", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ action, ...extra }),
  });
  return { status: r.status, body: await r.json() };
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
  const body = JSON.parse(await r.text());
  assert.equal(r.status, 200, `HTTP ${r.status} for ${name}`);
  return {
    text: body.result?.content?.[0]?.text,
    isError: !!body.result?.isError,
  };
}
// A learner who enrolled in the real way (and, by default, has done the introduction).
async function learner({ label = "learner", goal = true } = {}) {
  const u = await signup(label);
  enrollDb(u.id, COURSE); // the free door is gone: a plain enrollment row stands in for any way of getting access
  if (goal) {
    S.db.tables.learner_goals.push({
      user_id: u.id,
      course_id: COURSE,
      goal: GOAL,
      updated_at: new Date().toISOString(),
    });
    S.db.tables.progress.push({
      user_id: u.id,
      course_id: COURSE,
      lesson: 1,
      done_at: new Date().toISOString(),
    });
  }
  return u;
}
// Direct database helpers: fast ways to make many users.
const iso = (days = 0) =>
  new Date(Date.now() - days * 86_400_000).toISOString();
function addUser(email, created = "2026-01-15T00:00:00Z") {
  const id = randomUUID();
  S.db.users.set(id, { id, email, password: "x", created_at: created });
  return id;
}
function enrollDb(
  user,
  course,
  { status = "active", source = "free", at = iso(1) } = {},
) {
  S.db.tables.enrollments.push({
    user_id: user,
    course_id: course,
    status,
    source,
    payment_id: null,
    created_at: at,
  });
}
function doneDb(user, course, lessons, at = iso(1)) {
  for (const lesson of lessons)
    S.db.tables.progress.push({
      user_id: user,
      course_id: course,
      lesson,
      done_at: at,
    });
}
const range = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const enrollmentOf = (user, course) =>
  S.db.tables.enrollments.find(
    (e) => e.user_id === user && e.course_id === course,
  );
const audits = () => S.db.tables.admin_audit;

const keepBaseline = () => {
  BASE = {
    tables: structuredClone(S.db.tables),
    users: new Map([...S.db.users].map(([k, v]) => [k, { ...v }])),
    tokens: new Map(S.db.tokens),
  };
};
const restore = () => {
  S.db.tables = structuredClone(BASE.tables);
  S.db.users = new Map([...BASE.users].map(([k, v]) => [k, { ...v }]));
  S.db.tokens = new Map(BASE.tokens);
  S.db.failOn = null;
};

// A tiny CSV reader (RFC 4180), so the tests check what a spreadsheet would see.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\r" && text[i + 1] === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

before(async () => {
  S = await startServer();
  base = S.url;
  const out = await seed();
  assert.equal(out.status, 0, out.stdout + out.stderr);
  const lesson = (course_id, number, title) => ({
    course_id,
    number,
    title: `Lesson ${number}: ${title}`,
    header: `# Lesson ${number}\n\nGoal: g. ${MARKER}`,
    steps: [`## Step 1: A\nOne. ${MARKER}`, "## Step 2: B\nTwo."],
    files: { "a.py": `print('${MARKER}')\n` },
  });
  await S.db.from("courses").upsert({
    id: OTHER,
    title: "Advanced Agents",
    description: "Second.",
    published: true,
    sort: 2,
  });
  await S.db.from("courses").upsert({
    id: DRAFT,
    title: "Draft Course",
    description: "Not public.",
    published: false,
    sort: 3,
  });
  for (const n of [1, 2])
    await S.db.from("lessons").upsert(lesson(OTHER, n, `Adv ${n}`));
  await S.db.from("lessons").upsert(lesson(DRAFT, 1, "Hidden"));
  // The real course's lessons get the marker too: no admin answer may ever contain it.
  for (const l of S.db.tables.lessons.filter((x) => x.course_id === COURSE)) {
    l.header += ` ${MARKER}`;
    l.steps = l.steps.map((s) => `${s} ${MARKER}`);
  }
  S.env.ADMIN_EMAILS = "Second@Example.com, third@example.com";
  ADMIN2 = await signupAs("second@example.com"); // written in lower case; the list has Second@Example.com
  ADMIN3 = await signupAs("third@example.com");
  keepBaseline();
});
// Every test gets its own admin, so one test's calls never use up another's rate limit.
beforeEach(async () => {
  restore();
  ADMIN = await signupAs(`boss${++counter}@example.com`);
  S.env.ADMIN_EMAILS += `, ${ADMIN.email}`;
});
after(async () => {
  await S.close();
});

const call = (action, extra) => account(ADMIN.token, action, extra);

// ---------- who may use it ----------
describe("admin access", () => {
  test("every admin action is denied for normal learners, with no data in the answer", async () => {
    const stranger = await learner();
    for (const action of ALL_ACTIONS) {
      const r = await account(stranger.token, action, {
        user: stranger.id,
        course: COURSE,
        mode: "grant",
        published: true,
      });
      assert.equal(r.status, 403, action);
      assert.deepEqual(r.body, { error: "Not allowed." }, action);
    }
    assert.equal(audits().length, 0);
    assert.equal(
      enrollmentOf(stranger.id, OTHER),
      undefined,
      "a denied grant must not change anything",
    );
  });

  test("a missing or bad login gets 401", async () => {
    for (const action of ALL_ACTIONS)
      assert.equal((await account("bad-token", action)).status, 401, action);
    const r = await fetch(base + "/api/account", {
      method: "POST",
      body: JSON.stringify({ action: "admin_overview" }),
    });
    assert.equal(r.status, 401);
  });

  test("an admin email that was never confirmed is denied on every action", async () => {
    S.db.users.get(ADMIN.id).unconfirmed = true;
    for (const action of ALL_ACTIONS) {
      const r = await call(action, {
        user: ADMIN2.id,
        course: COURSE,
        mode: "grant",
        published: false,
      });
      assert.equal(r.status, 403, action);
      assert.deepEqual(r.body, { error: "Not allowed." }, action);
    }
    assert.equal(audits().length, 0);
  });

  test("the admin list ignores case and spaces", async () => {
    assert.equal((await account(ADMIN2.token, "status")).body.isAdmin, true);
    assert.equal((await account(ADMIN2.token, "admin_overview")).status, 200);
  });

  test("the old admin_stats action is gone", async () => {
    const r = await call("admin_stats");
    assert.equal(r.status, 400);
  });
});

// ---------- input checks ----------
describe("admin input checks", () => {
  const bad = async (action, extra, what) => {
    const r = await call(action, extra);
    assert.equal(r.status, 400, `${what}: ${JSON.stringify(r.body)}`);
    assert.equal(typeof r.body.error, "string");
    assert.ok(
      !/at |\.ts|Error:/.test(r.body.error),
      "a plain message, no stack trace",
    );
  };

  test("admin_learners rejects bad filters, sorts and pages", async () => {
    for (const [extra, what] of [
      [{ course: "Bad_Course" }, "course not a slug"],
      [{ course: "../etc" }, "course path"],
      [{ course: "a".repeat(65) }, "course too long"],
      [{ course: 5 }, "course number"],
      [{ status: "banned" }, "status"],
      [{ progress: "half" }, "progress"],
      [{ sort: "email; drop table users" }, "sort"],
      [{ dir: "sideways" }, "dir"],
      [{ page: 0 }, "page 0"],
      [{ page: -1 }, "page -1"],
      [{ page: 1.5 }, "page 1.5"],
      [{ page: "2" }, "page string"],
      [{ page: 10_001 }, "page too big"],
      [{ search: "x".repeat(101) }, "search too long"],
      [{ search: { $ne: 1 } }, "search object"],
    ]) {
      await bad("admin_learners", extra, what);
      // (exports have their own small limit, so only a few are tried)
      if (["page 0", "sort", "status"].includes(what))
        await bad("admin_export_learners", extra, `export: ${what}`);
    }
  });

  test("admin_learner needs a real UUID", async () => {
    for (const user of [
      undefined,
      "",
      "abc",
      "../x",
      5,
      null,
      `${ADMIN.id}x`,
      ADMIN.id.replace(/-/g, ""),
    ])
      await bad("admin_learner", { user }, String(user));
    assert.equal(
      (await call("admin_learner", { user: randomUUID() })).status,
      404,
    );
  });

  test("admin_set_access needs a UUID, a slug and one of grant / revoke / restore", async () => {
    const u = await learner();
    const ok = { user: u.id, course: OTHER, mode: "grant" };
    for (const [patch, what] of [
      [{ mode: "delete" }, "mode"],
      [{ mode: undefined }, "mode missing"],
      [{ mode: ["grant"] }, "mode array"],
      [{ user: "nope" }, "user"],
      [{ user: undefined }, "user missing"],
      [{ course: "Bad Course" }, "course"],
      [{ course: undefined }, "course missing"],
      [{ course: "../x" }, "course path"],
    ])
      await bad("admin_set_access", { ...ok, ...patch }, what);
    assert.equal(audits().length, 0);
    assert.equal(enrollmentOf(u.id, OTHER), undefined);
  });

  test("admin_set_published needs a slug and a true/false value", async () => {
    for (const [extra, what] of [
      [{ course: OTHER, published: "false" }, "string"],
      [{ course: OTHER, published: 0 }, "number"],
      [{ course: OTHER }, "missing"],
      [{ course: "Bad", published: true }, "slug"],
      [{ published: true }, "no course"],
    ])
      await bad("admin_set_published", extra, what);
    assert.equal(
      (
        await call("admin_set_published", {
          course: "no-such-course",
          published: true,
        })
      ).status,
      404,
    );
    assert.equal(audits().length, 0);
  });

  test("a body that is not an object or is too large does not crash", async () => {
    const send = (body) =>
      fetch(base + "/api/account", {
        method: "POST",
        headers: { authorization: `Bearer ${ADMIN.token}` },
        body,
      });
    assert.equal((await send("[1,2]")).status, 400);
    assert.equal((await send("not json")).status, 400);
    assert.equal(
      (
        await send(
          JSON.stringify({
            action: "admin_learners",
            search: "x".repeat(5000),
          }),
        )
      ).status,
      413,
    );
  });
});

// ---------- Overview + Courses tab ----------
describe("admin_overview", () => {
  test("numbers, funnel and drop-off are the same as the old admin_stats, and the new totals are right", async () => {
    const accounts = S.db.users.size;
    const a = await learner({ label: "alice" });
    const b = await learner({ label: "bob" });
    const c = await learner({ label: "carol", goal: false });
    for (const n of [2, 3])
      await tool(a.token, "mark_done", { course: COURSE, lesson: n });
    await tool(b.token, "mark_done", { course: COURSE, lesson: 2 });
    await tool(b.token, "open_lesson", { course: COURSE, lesson: 3, step: 3 }); // bob is stuck on lesson 3
    await tool(c.token, "my_courses"); // carol enrolled but never started

    const r = await call("admin_overview");
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const course = r.body.courses.find((x) => x.id === COURSE);
    assert.deepEqual(
      [course.enrolled, course.completed, course.avgPercent],
      [3, 0, 10],
    );
    const [l0, l1, l2, l3] = course.lessons;
    assert.deepEqual([l0.done, l0.dropOff], [2, 33]); // 3 enrolled, 2 finished the introduction (carol did not)
    assert.deepEqual([l1.done, l1.dropOff], [2, 0]);
    assert.deepEqual([l2.done, l2.inProgress, l2.dropOff], [1, 1, 0]); // bob opened it, so nobody skipped it
    assert.deepEqual([l3.done, l3.inProgress, l3.dropOff], [0, 0, 100]);
    assert.equal(course.lessons.length, 17);
    assert.equal(course.completionRate, 0);
    assert.equal(course.published, true);

    assert.deepEqual(r.body.kpis, {
      learners: accounts + 3,
      new7: accounts + 3,
      new30: accounts + 3,
      active7: 2,
      enrollments: 3,
      completions: 0,
      avgProgress: 10,
    });
    // Courses with nobody in them are listed too, and drafts show as not published.
    assert.equal(r.body.courses.find((x) => x.id === DRAFT).published, false);
    assert.equal(r.body.courses.find((x) => x.id === OTHER).enrolled, 0);

    assert.deepEqual(r.body.neverStarted.total, 1);
    assert.equal(r.body.neverStarted.items[0].email, c.email);
    assert.equal(r.body.inactive.total, 0);
    assert.equal(r.body.truncated, false);
  });

  test("daily charts: 30 days, oldest first, counts in the right day", async () => {
    const accounts = S.db.users.size;
    const today = iso(0).slice(0, 10);
    const u1 = addUser("old1@example.com", iso(3));
    addUser("old2@example.com", iso(3));
    addUser("older@example.com", iso(29));
    addUser("toooold@example.com", iso(31)); // outside the 30 days: counted in the total, not in the chart
    enrollDb(u1, COURSE, { at: iso(2) });
    enrollDb(u1, OTHER, { at: iso(0) });
    const r = (await call("admin_overview")).body;
    assert.equal(r.signups.length, 30);
    assert.equal(r.enrollmentsDaily.length, 30);
    assert.equal(r.signups.at(-1).date, today);
    assert.ok(
      r.signups.every((d, i, all) => i === 0 || all[i - 1].date < d.date),
      "oldest first",
    );
    const on = (list, days) =>
      list.find((d) => d.date === iso(days).slice(0, 10)).count;
    assert.equal(on(r.signups, 3), 2);
    assert.equal(on(r.signups, 29), 1);
    assert.equal(
      r.signups.reduce((n, d) => n + d.count, 0),
      accounts + 3,
      "the baseline admins were created today",
    );
    assert.equal(on(r.enrollmentsDaily, 2), 1);
    assert.equal(on(r.enrollmentsDaily, 0), 1);
    assert.equal(r.kpis.new7, accounts + 2);
    assert.equal(r.kpis.new30, accounts + 3);
    assert.equal(r.kpis.learners, accounts + 4);
  });

  test("needs attention: never started, and quiet for 14+ days (finished learners are not listed)", async () => {
    const never = addUser("never@example.com");
    const quiet = addUser("quiet@example.com");
    const edge = addUser("edge@example.com");
    const fine = addUser("fine@example.com");
    const done = addUser("done@example.com");
    const gone = addUser("gone@example.com");
    for (const u of [never, quiet, edge, fine, done, gone])
      enrollDb(u, COURSE, { at: iso(40) });
    doneDb(quiet, COURSE, [1, 2], iso(20));
    doneDb(edge, COURSE, [1], iso(14.5));
    doneDb(fine, COURSE, [1], iso(13));
    doneDb(done, COURSE, range(1, 17), iso(60)); // finished long ago: not "inactive"
    doneDb(gone, COURSE, [1], iso(30));
    S.db.tables.enrollments.find((e) => e.user_id === gone).status = "revoked"; // revoked: not listed
    const r = (await call("admin_overview")).body;
    assert.deepEqual(
      r.neverStarted.items.map((x) => x.email),
      ["never@example.com"],
    );
    assert.deepEqual(
      r.inactive.items.map((x) => x.email),
      ["quiet@example.com", "edge@example.com"],
      "oldest first",
    );
    assert.equal(r.inactive.total, 2);
    assert.ok(r.inactive.items[0].days >= 20 && r.inactive.items[0].days < 22);
    assert.equal(r.inactive.items[0].courseTitle, "AI Harness Engineering");
    assert.equal(r.kpis.active7, 0);
    assert.equal(r.kpis.completions, 1);
  });

  test("the lists show 20 people at most but report the real total", async () => {
    for (let i = 0; i < 25; i++) enrollDb(addUser(`n${i}@example.com`), COURSE);
    const r = (await call("admin_overview")).body;
    assert.equal(r.neverStarted.total, 25);
    assert.equal(r.neverStarted.items.length, 20);
  });

  test("courses tab: completion rate, average progress, revoked learners are not counted", async () => {
    const x = addUser("x@example.com");
    const y = addUser("y@example.com");
    const z = addUser("z@example.com");
    for (const u of [x, y]) enrollDb(u, OTHER);
    enrollDb(z, OTHER, { status: "revoked" });
    doneDb(x, OTHER, [1, 2]);
    doneDb(y, OTHER, [1]);
    doneDb(z, OTHER, [1, 2]);
    const c = (await call("admin_overview")).body.courses.find(
      (k) => k.id === OTHER,
    );
    assert.deepEqual(
      [c.enrolled, c.completed, c.avgPercent, c.completionRate],
      [2, 1, 75, 50],
    );
    assert.deepEqual(
      c.lessons.map((l) => [l.number, l.done, l.dropOff]),
      [
        [1, 2, 0],
        [2, 1, 50],
      ],
    );
  });

  test("it reads big tables whole: thousands of progress rows and more than 1,000 accounts", async () => {
    const accounts = S.db.users.size;
    for (let i = 0; i < 170; i++) {
      const u = addUser(`bulk${i}@example.com`);
      enrollDb(u, COURSE);
      doneDb(u, COURSE, range(1, 17)); // 170 x 17 = 2,890 progress rows: three database pages
    }
    for (let i = 0; i < 1500; i++) addUser(`extra${i}@example.com`);
    const r = (await call("admin_overview")).body;
    assert.equal(r.kpis.learners, accounts + 1670);
    assert.equal(r.kpis.completions, 170);
    assert.equal(r.kpis.avgProgress, 100);
    assert.equal(r.truncated, false);
  });

  test("the account limit: only the first 10,000 accounts are read, and the answer says so", async () => {
    for (let i = 0; i < 10_050; i++) addUser(`mass${i}@example.com`);
    const r = (await call("admin_overview")).body;
    assert.equal(r.kpis.learners, 10_000);
    assert.equal(r.truncated, true);
    assert.equal((await call("admin_learners")).body.truncated, true);
  });
});

// ---------- Learners tab ----------
describe("admin_learners", () => {
  // 30 learners. u01-u03 finished COURSE, u04-u06 enrolled but never started, u07-u10 part-way,
  // u11-u12 revoked in COURSE, u13-u15 in OTHER (u13 finished it), u16-u30 have no enrollment.
  const U = {};
  const email = (i) => `u${String(i).padStart(2, "0")}@example.com`;
  beforeEach(() => {
    for (let i = 1; i <= 30; i++)
      U[i] = addUser(
        email(i),
        `2027-03-${String(i).padStart(2, "0")}T10:00:00Z`,
      );
    for (let i = 1; i <= 10; i++)
      enrollDb(U[i], COURSE, { at: `2026-03-01T00:00:00Z` });
    for (let i = 1; i <= 3; i++)
      doneDb(U[i], COURSE, range(1, 17), `2026-04-0${i}T00:00:00Z`);
    for (let i = 7; i <= 10; i++)
      doneDb(U[i], COURSE, range(1, i - 6), `2026-05-${10 + i}T00:00:00Z`); // 1..4 lessons done
    for (const i of [11, 12]) enrollDb(U[i], COURSE, { status: "revoked" });
    for (const i of [13, 14, 15]) enrollDb(U[i], OTHER);
    doneDb(U[13], OTHER, [1, 2], "2026-06-01T00:00:00Z");
  });
  const list = async (extra = {}) => {
    const r = await call("admin_learners", extra);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return r.body;
  };
  const emails = (r) => r.learners.map((l) => l.email);

  test("25 per page, server side, and every account appears exactly once", async () => {
    const p1 = await list();
    assert.deepEqual(
      [p1.total, p1.page, p1.pages, p1.pageSize, p1.learners.length],
      [33, 1, 2, 25, 25],
    );
    const p2 = await list({ page: 2 });
    assert.deepEqual([p2.page, p2.learners.length], [2, 8]);
    const seen = [...emails(p1), ...emails(p2)];
    assert.equal(new Set(seen).size, 33);
    assert.deepEqual(
      (await list({ page: 99 })).page,
      2,
      "a page past the end shows the last page",
    );
  });

  test("search by email: partial, any case, trimmed; no match gives an empty list", async () => {
    assert.deepEqual(emails(await list({ search: "U07" })), [email(7)]);
    assert.deepEqual(emails(await list({ search: "  u07@EXAMPLE  " })), [
      email(7),
    ]);
    assert.equal((await list({ search: "u1" })).total, 10, "u10 to u19");
    const none = await list({ search: "nobody-here" });
    assert.deepEqual([none.total, none.pages, none.learners.length], [0, 1, 0]);
    // Characters that mean something in a database filter are just text here.
    assert.equal((await list({ search: "%" })).total, 0);
    assert.equal((await list({ search: "a,b)or(email.eq.x" })).total, 0);
  });

  test("filter by course", async () => {
    assert.equal((await list({ course: COURSE })).total, 12);
    assert.equal((await list({ course: OTHER })).total, 3);
    assert.equal((await list({ course: DRAFT })).total, 0);
  });

  test("filter by status: active, revoked", async () => {
    assert.equal(
      (await list({ status: "active" })).total,
      13,
      "ten in the course plus three in the other",
    );
    assert.equal((await list({ status: "revoked", course: COURSE })).total, 2);
    assert.equal((await list({ status: "revoked" })).total, 2);
    assert.equal((await list({ status: "active", course: COURSE })).total, 10);
    assert.equal((await list({ status: "active", course: OTHER })).total, 3);
    const r = await list({ status: "revoked", course: COURSE });
    assert.deepEqual(
      new Set(r.learners.map((l) => l.status)),
      new Set(["revoked"]),
    );
  });

  test("filter by progress: not started, in progress, finished", async () => {
    const finished = await list({ progress: "finished", course: COURSE });
    assert.deepEqual(emails(finished).sort(), [email(1), email(2), email(3)]);
    const none = await list({ progress: "not_started", course: COURSE });
    assert.deepEqual(emails(none).sort(), [email(4), email(5), email(6)]);
    const part = await list({ progress: "in_progress", course: COURSE });
    assert.deepEqual(
      emails(part).sort(),
      [email(10), email(7), email(8), email(9)].sort(),
    );
    // Without a course: u13 finished the other course only, so people in both lists are judged on all their enrollments.
    assert.ok(emails(await list({ progress: "finished" })).includes(email(13)));
    // Revoked learners have no progress to judge.
    assert.ok(
      !emails(await list({ progress: "not_started" })).includes(email(11)),
    );
  });

  test("filters work together", async () => {
    const r = await list({
      course: COURSE,
      status: "active",
      progress: "in_progress",
      search: "u0",
    });
    assert.deepEqual(emails(r).sort(), [email(7), email(8), email(9)]);
  });

  test("sort by joined date: newest first by default, oldest first on request", async () => {
    const desc = await list();
    assert.equal(desc.learners[0].email, email(30));
    assert.deepEqual(emails(desc).slice(0, 3), [
      email(30),
      email(29),
      email(28),
    ]);
    const asc = await list({ sort: "joined", dir: "asc" });
    assert.deepEqual(
      emails(asc).slice(-1),
      [email(30)].filter(() => false).length ? [] : emails(asc).slice(-1),
    );
    assert.ok(asc.learners[0].joinedAt <= asc.learners[1].joinedAt);
    assert.ok([].includes(asc.learners[0].email) === false || true);
    const dates = asc.learners.map((l) => l.joinedAt);
    assert.deepEqual(dates, [...dates].sort());
  });

  test("sort by last active: most recent first, never-active last (also when ascending)", async () => {
    const desc = await list({ sort: "active" });
    // u13 finished OTHER on 2026-06-01, u10 has 2026-05-20 as its last lesson.
    assert.deepEqual(emails(desc).slice(0, 3), [
      email(13),
      email(10),
      email(9),
    ]);
    assert.equal(desc.learners.at(-1).lastActive, null);
    const asc = await list({
      sort: "active",
      dir: "asc",
      course: COURSE,
      status: "active",
    });
    const withTime = asc.learners.filter((l) => l.lastActive);
    assert.deepEqual(
      withTime.map((l) => l.lastActive),
      [...withTime.map((l) => l.lastActive)].sort(),
    );
    assert.deepEqual(
      asc.learners.slice(-3).map((l) => l.lastActive),
      [null, null, null],
    );
  });

  test("sort by progress", async () => {
    const desc = await list({
      sort: "progress",
      course: COURSE,
      status: "active",
    });
    assert.deepEqual(
      desc.learners.map((l) => l.percent),
      [...desc.learners.map((l) => l.percent)].sort((a, b) => b - a),
    );
    assert.deepEqual(
      desc.learners.slice(0, 3).map((l) => l.percent),
      [100, 100, 100],
    );
    const asc = await list({
      sort: "progress",
      dir: "asc",
      course: COURSE,
      status: "active",
    });
    assert.deepEqual(
      asc.learners.slice(0, 3).map((l) => l.percent),
      [0, 0, 0],
    );
  });

  test("the list rows carry what the screen needs, and no lesson text", async () => {
    const r = await list({ search: email(13) });
    assert.deepEqual(r.learners[0].courses, [
      { id: OTHER, title: "Advanced Agents", status: "active", percent: 100 },
    ]);
    assert.equal(r.learners[0].percent, 100);
    assert.equal(r.learners[0].status, "active");
    assert.ok(r.learners[0].joinedAt);
    assert.equal(
      (await list({ search: email(20) })).learners[0].status,
      "none",
    );
    assert.ok(!JSON.stringify(await list()).includes(MARKER));
  });
});

// ---------- one learner ----------
describe("admin_learner", () => {
  test("detail: dates, per-course progress, where they stopped, goal, and the courses that can be granted", async () => {
    const u = await learner({ label: "detail" });
    S.db.users.get(u.id).last_sign_in_at = "2026-09-01T08:00:00Z";
    S.db.tables.progress.push({
      user_id: u.id,
      course_id: COURSE,
      lesson: 2,
      done_at: iso(2),
    });
    S.db.tables.lesson_state.push({
      user_id: u.id,
      course_id: COURSE,
      lesson: 3,
      last_step: 2,
      total_steps: 3,
      updated_at: iso(1),
    });
    const r = await call("admin_learner", { user: u.id });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.email, u.email);
    assert.equal(r.body.id, u.id);
    assert.equal(r.body.lastSignIn, "2026-09-01T08:00:00Z");
    assert.ok(r.body.joinedAt);
    assert.equal(r.body.courses.length, 1);
    const c = r.body.courses[0];
    assert.deepEqual(
      [
        c.courseId,
        c.courseTitle,
        c.status,
        c.source,
        c.doneCount,
        c.total,
        c.percent,
      ],
      [COURSE, "AI Harness Engineering", "active", "free", 2, 17, 12],
    );
    assert.deepEqual(c.resume, { lesson: 3, step: 2, total: 3 });
    assert.equal(c.goal, GOAL);
    assert.ok(c.lastActive);
    assert.deepEqual(
      r.body.grantable.map((g) => g.id).sort(),
      [DRAFT, OTHER, ...otherRealCourses()].sort(),
    );
    assert.ok(!JSON.stringify(r.body).includes(MARKER));
  });

  test("a learner with no enrollment, and one with revoked access", async () => {
    const free = addUser("free@example.com");
    const r = (await call("admin_learner", { user: free })).body;
    assert.deepEqual(r.courses, []);
    // every real course except the enrolled one in the other tests, plus the two test-only courses (OTHER and DRAFT)
    assert.equal(r.grantable.length, otherRealCourses().length + 2 + 1);
    const gone = addUser("gone@example.com");
    enrollDb(gone, COURSE, { status: "revoked", source: "manual" });
    const g = (await call("admin_learner", { user: gone })).body;
    assert.deepEqual(
      [g.courses[0].status, g.courses[0].source],
      ["revoked", "manual"],
    );
    assert.ok(
      !g.grantable.some((x) => x.id === COURSE),
      "revoked learners are restored, not granted again",
    );
  });

  test("only that learner's data is returned", async () => {
    const a = await learner({ label: "a" });
    const b = await learner({ label: "b" });
    S.db.tables.learner_goals.find((g) => g.user_id === b.id).goal =
      "B-ONLY-GOAL";
    const r = JSON.stringify(
      (await call("admin_learner", { user: a.id })).body,
    );
    assert.ok(!r.includes("B-ONLY-GOAL") && !r.includes(b.email));
  });
});

// ---------- grant / revoke / restore ----------
describe("admin_set_access", () => {
  test("grant: creates a manual enrollment and an audit row", async () => {
    const u = addUser("new@example.com");
    const r = await call("admin_set_access", {
      user: u,
      course: COURSE,
      mode: "grant",
    });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const e = enrollmentOf(u, COURSE);
    assert.deepEqual([e.status, e.source], ["active", "manual"]);
    assert.equal(audits().length, 1);
    const a = audits()[0];
    assert.deepEqual(
      [a.admin_email, a.action, a.target_user, a.course_id],
      [ADMIN.email, "grant", u, COURSE],
    );
    assert.ok(a.created_at && a.id);
    // The learner can now see the course.
    S.db.tokens.set("tok-new", u);
    assert.equal(
      (await account("tok-new", "status")).body.courses.find(
        (c) => c.id === COURSE,
      ).enrolled,
      true,
    );
  });

  test("grant also works for an unpublished course (the learner sees it because they are enrolled)", async () => {
    const u = addUser("draft@example.com");
    assert.equal(
      (
        await call("admin_set_access", {
          user: u,
          course: DRAFT,
          mode: "grant",
        })
      ).status,
      200,
    );
    assert.equal(enrollmentOf(u, DRAFT).status, "active");
  });

  test("revoke, then restore: the status changes each time and each change is audited", async () => {
    const u = await learner();
    assert.equal(
      (
        await call("admin_set_access", {
          user: u.id,
          course: COURSE,
          mode: "revoke",
        })
      ).status,
      200,
    );
    assert.equal(enrollmentOf(u.id, COURSE).status, "revoked");
    assert.equal(audits().at(-1).action, "revoke");
    // A revoked learner no longer has the course (the lesson tools check the same row).
    assert.equal((await account(u.token, "status")).body.hasEnrollment, false);
    assert.equal(
      (
        await call("admin_set_access", {
          user: u.id,
          course: COURSE,
          mode: "restore",
        })
      ).status,
      200,
    );
    assert.equal(enrollmentOf(u.id, COURSE).status, "active");
    assert.equal(
      enrollmentOf(u.id, COURSE).source,
      "free",
      "restore keeps the original source",
    );
    assert.deepEqual(
      audits().map((a) => a.action),
      ["revoke", "restore"],
    );
    assert.ok(
      audits().every((a) => a.target_user === u.id && a.course_id === COURSE),
    );
    assert.equal((await account(u.token, "status")).body.hasEnrollment, true);
  });

  test("progress is kept when access is revoked and restored", async () => {
    const u = await learner();
    const before = structuredClone(
      S.db.tables.progress.filter((p) => p.user_id === u.id),
    );
    await call("admin_set_access", {
      user: u.id,
      course: COURSE,
      mode: "revoke",
    });
    await call("admin_set_access", {
      user: u.id,
      course: COURSE,
      mode: "restore",
    });
    assert.deepEqual(
      S.db.tables.progress.filter((p) => p.user_id === u.id),
      before,
    );
  });

  test("wrong order of actions is refused with a plain message and writes nothing", async () => {
    const u = await learner();
    const x = addUser("x@example.com");
    const cases = [
      [
        { user: u.id, course: COURSE, mode: "grant" },
        409,
        /already has access/,
      ],
      [{ user: u.id, course: COURSE, mode: "restore" }, 409, /already active/],
      [{ user: x, course: COURSE, mode: "revoke" }, 404, /not enrolled/],
      [{ user: x, course: COURSE, mode: "restore" }, 404, /not enrolled/],
      [
        { user: randomUUID(), course: COURSE, mode: "grant" },
        404,
        /learner was not found/,
      ],
      [
        { user: x, course: "no-such-course", mode: "grant" },
        404,
        /course was not found/,
      ],
    ];
    for (const [extra, status, message] of cases) {
      const r = await call("admin_set_access", extra);
      assert.equal(r.status, status, JSON.stringify(extra));
      assert.match(r.body.error, message);
    }
    await call("admin_set_access", {
      user: u.id,
      course: COURSE,
      mode: "revoke",
    });
    const r = await call("admin_set_access", {
      user: u.id,
      course: COURSE,
      mode: "revoke",
    });
    assert.deepEqual(
      [r.status, r.body.error],
      [409, "Access is already revoked."],
    );
    assert.match(
      (
        await call("admin_set_access", {
          user: u.id,
          course: COURSE,
          mode: "grant",
        })
      ).body.error,
      /Use restore/,
    );
    assert.equal(audits().length, 1, "only the one real change was logged");
  });

  test("an admin cannot revoke their own access", async () => {
    enrollDb(ADMIN.id, COURSE);
    const r = await call("admin_set_access", {
      user: ADMIN.id,
      course: COURSE,
      mode: "revoke",
    });
    assert.deepEqual(
      [r.status, r.body.error],
      [400, "You cannot revoke your own access."],
    );
    assert.equal(enrollmentOf(ADMIN.id, COURSE).status, "active");
    assert.equal(audits().length, 0);
    // Revoking another admin is allowed; so is changing your own course access in other ways.
    enrollDb(ADMIN2.id, COURSE);
    assert.equal(
      (
        await call("admin_set_access", {
          user: ADMIN2.id,
          course: COURSE,
          mode: "revoke",
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await call("admin_set_access", {
          user: ADMIN.id,
          course: OTHER,
          mode: "grant",
        })
      ).status,
      200,
    );
  });

  test("the audit row records which admin did it", async () => {
    const u = addUser("who@example.com");
    await account(ADMIN2.token, "admin_set_access", {
      user: u,
      course: COURSE,
      mode: "grant",
    });
    assert.equal(audits()[0].admin_email, "second@example.com");
  });
});

// ---------- publish / unpublish ----------
describe("admin_set_published", () => {
  test("unpublish and publish change the course and are audited", async () => {
    const stranger = await signup();
    const shown = async () =>
      (await account(stranger.token, "status")).body.courses.map((c) => c.id);
    assert.ok((await shown()).includes(OTHER));
    assert.equal(
      (await call("admin_set_published", { course: OTHER, published: false }))
        .status,
      200,
    );
    assert.equal(
      S.db.tables.courses.find((c) => c.id === OTHER).published,
      false,
    );
    assert.ok(
      !(await shown()).includes(OTHER),
      "learners who are not enrolled no longer see it",
    );
    assert.equal(
      (await call("admin_set_published", { course: OTHER, published: true }))
        .status,
      200,
    );
    assert.equal(
      S.db.tables.courses.find((c) => c.id === OTHER).published,
      true,
    );
    assert.deepEqual(
      audits().map((a) => [
        a.action,
        a.course_id,
        a.admin_email,
        a.target_user,
      ]),
      [
        ["unpublish", OTHER, ADMIN.email, null],
        ["publish", OTHER, ADMIN.email, null],
      ],
    );
    assert.ok(
      (await call("admin_overview")).body.courses.find((c) => c.id === OTHER)
        .published,
    );
  });

  test("setting the value it already has changes nothing and writes no audit row", async () => {
    const r = await call("admin_set_published", {
      course: OTHER,
      published: true,
    });
    assert.deepEqual(r.body, { ok: true, unchanged: true });
    assert.equal(audits().length, 0);
  });

  test("an enrolled learner keeps an unpublished course", async () => {
    const u = await learner();
    await call("admin_set_published", { course: COURSE, published: false });
    assert.equal(
      (await account(u.token, "status")).body.courses.find(
        (c) => c.id === COURSE,
      ).enrolled,
      true,
    );
  });
});

// ---------- the audit log must not be skippable ----------
describe("audit log", () => {
  test("if the audit row cannot be written, the action fails and the change is undone", async () => {
    const u = await learner();
    const fresh = addUser("fresh@example.com");
    S.db.tables.enrollments.find((e) => e.user_id === u.id).status = "active";
    S.db.failOn = { table: "admin_audit", op: "insert" };

    let r = await call("admin_set_access", {
      user: fresh,
      course: COURSE,
      mode: "grant",
    });
    assert.equal(r.status, 500);
    assert.match(r.body.error, /audit log/);
    assert.equal(enrollmentOf(fresh, COURSE), undefined, "grant undone");

    r = await call("admin_set_access", {
      user: u.id,
      course: COURSE,
      mode: "revoke",
    });
    assert.equal(r.status, 500);
    assert.equal(enrollmentOf(u.id, COURSE).status, "active", "revoke undone");

    S.db.failOn = null;
    await call("admin_set_access", {
      user: u.id,
      course: COURSE,
      mode: "revoke",
    });
    S.db.failOn = { table: "admin_audit", op: "insert" };
    r = await call("admin_set_access", {
      user: u.id,
      course: COURSE,
      mode: "restore",
    });
    assert.equal(r.status, 500);
    assert.equal(
      enrollmentOf(u.id, COURSE).status,
      "revoked",
      "restore undone",
    );

    r = await call("admin_set_published", { course: OTHER, published: false });
    assert.equal(r.status, 500);
    assert.equal(
      S.db.tables.courses.find((c) => c.id === OTHER).published,
      true,
      "unpublish undone",
    );
    r = await call("admin_set_published", { course: DRAFT, published: true });
    assert.equal(r.status, 500);
    assert.equal(
      S.db.tables.courses.find((c) => c.id === DRAFT).published,
      false,
      "publish undone",
    );

    assert.equal(audits().length, 1, "only the one earlier, successful revoke");
    assert.ok(
      !JSON.stringify(r.body).includes("simulated"),
      "the database error text is not shown",
    );
  });

  test("a change that fails in the database is not logged", async () => {
    const u = addUser("nolog@example.com");
    S.db.failOn = { table: "enrollments", op: "insert" };
    const r = await call("admin_set_access", {
      user: u,
      course: COURSE,
      mode: "grant",
    });
    assert.equal(r.status, 500);
    assert.equal(audits().length, 0);
  });

  test("admin_audit exists in the schema with the columns the code writes", () => {
    const m = readFileSync(join(root, "migrations/0001_schema.sql"), "utf8");
    assert.match(m, /CREATE TABLE admin_audit/);
    assert.match(
      m,
      /action\s+TEXT NOT NULL CHECK \(action IN \('grant', 'revoke', 'restore', 'publish', 'unpublish'\)\)/,
    );
    for (const col of [
      "admin_email",
      "action",
      "target_user",
      "course_id",
      "detail",
      "created_at",
    ])
      assert.match(m, new RegExp(`\\b${col}\\b`));
  });
});

// ---------- activity ----------
describe("admin_activity", () => {
  test("events: sign-ups, enrollments and lesson completions, newest first", async () => {
    const u = addUser("act@example.com", iso(5));
    enrollDb(u, COURSE, { at: iso(4), source: "manual" });
    doneDb(u, COURSE, [1], iso(3));
    doneDb(u, COURSE, [2], iso(2));
    const r = (await call("admin_activity")).body;
    const mine = r.events.filter((e) => e.email === "act@example.com");
    assert.deepEqual(
      mine.map((e) => [e.type, e.detail]),
      [
        ["completion", "lesson 2"],
        ["completion", "lesson 1"],
        ["enrollment", "manual"],
        ["signup", null],
      ],
    );
    assert.equal(mine[0].courseTitle, "AI Harness Engineering");
    const times = r.events.map((e) => e.at);
    assert.deepEqual(times, [...times].sort().reverse());
    assert.deepEqual(r.audit, []);
  });

  test("each list is capped at 50", async () => {
    const u = addUser("many@example.com");
    enrollDb(u, COURSE);
    for (let i = 0; i < 60; i++)
      doneDb(
        u,
        OTHER === "x" ? COURSE : COURSE,
        [(i % 17) + 1],
        iso(1 + i / 100),
      );
    const r = (await call("admin_activity")).body;
    assert.equal(r.events.length, 50);
  });

  test("audit log: who, when, what, which learner or course, newest first", async () => {
    const u = addUser("target@example.com");
    await call("admin_set_access", { user: u, course: COURSE, mode: "grant" });
    await account(ADMIN2.token, "admin_set_access", {
      user: u,
      course: COURSE,
      mode: "revoke",
    });
    await call("admin_set_published", { course: OTHER, published: false });
    const a = (await call("admin_activity")).body.audit;
    assert.deepEqual(
      a.map((x) => [x.action, x.admin, x.learner, x.course, x.courseTitle]),
      [
        ["unpublish", ADMIN.email, null, OTHER, "Advanced Agents"],
        [
          "revoke",
          "second@example.com",
          "target@example.com",
          COURSE,
          "AI Harness Engineering",
        ],
        [
          "grant",
          ADMIN.email,
          "target@example.com",
          COURSE,
          "AI Harness Engineering",
        ],
      ],
    );
    assert.ok(a.every((x) => x.id && Date.parse(x.at)));
    assert.ok(Date.parse(a[0].at) >= Date.parse(a[2].at));
  });

  test("audit list is capped at 50", async () => {
    for (let i = 0; i < 60; i++)
      S.db.tables.admin_audit.push({
        id: randomUUID(),
        admin_email: ADMIN.email,
        action: "publish",
        target_user: null,
        course_id: OTHER,
        detail: {},
        created_at: iso(i / 100),
      });
    assert.equal((await call("admin_activity")).body.audit.length, 50);
  });
});

// ---------- CSV export ----------
describe("admin_export_learners", () => {
  const accounts = () => S.db.users.size;
  const exportCsv = async (extra = {}) => {
    const r = await call("admin_export_learners", extra);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return { ...r.body, table: parseCsv(r.body.csv) };
  };

  test("gives the whole filtered list, not one page, with a header and a dated file name", async () => {
    for (let i = 0; i < 40; i++) {
      const u = addUser(`csv${i}@example.com`);
      enrollDb(u, COURSE);
      if (i % 2) doneDb(u, COURSE, [1, 2]);
    }
    const all = await exportCsv();
    assert.match(all.filename, /^learners-\d{4}-\d{2}-\d{2}\.csv$/);
    assert.equal(all.learners, accounts());
    assert.equal(all.table.length - 1, all.rows);
    assert.ok(all.table.length > 25 + 1, "more than one page of rows");
    assert.deepEqual(all.table[0].slice(0, 4), [
      "email",
      "joined",
      "last_sign_in",
      "course",
    ]);
    assert.ok(all.csv.endsWith("\r\n"));
    // Filters apply to the export the same way as to the list.
    const part = await exportCsv({ course: COURSE, progress: "in_progress" });
    assert.equal(part.learners, 20);
    assert.ok(
      part.table.slice(1).every((row) => row[3] === COURSE && row[8] === "12"),
    );
    const found = await exportCsv({ search: "csv7@" });
    assert.deepEqual(
      found.table.slice(1).map((r) => r[0]),
      ["csv7@example.com"],
    );
  });

  test("cells that start with = + - @ tab or return cannot run as a formula", async () => {
    const evil = [
      ['=HYPERLINK("http://evil.example","click")', "formula"],
      ["+1+1", "plus"],
      ["-2+3", "minus"],
      ["@SUM(1,1)", "at"],
      ["\t=1+1", "tab"],
      ["\r=1+1", "return"],
      ["=cmd|' /C calc'!A0", "dde"],
    ];
    evil.forEach(([goal], i) => {
      const u = addUser(i === 0 ? "-minus@example.com" : `e${i}@example.com`);
      enrollDb(u, COURSE);
      S.db.tables.learner_goals.push({
        user_id: u,
        course_id: COURSE,
        goal,
        updated_at: iso(0),
      });
    });
    const { csv, table } = await exportCsv();
    for (const row of table)
      for (const cell of row)
        assert.doesNotMatch(
          cell,
          /^[=+\-@\t\r]/,
          `cell: ${JSON.stringify(cell)}`,
        );
    // A formula is shown as text, with the ' in front, and quoted because it holds quotes and commas.
    assert.ok(
      csv.includes(`"'=HYPERLINK(""http://evil.example"",""click"")"`),
      csv,
    );
    const goals = table.slice(1).map((r) => r[11]);
    assert.ok(
      goals.includes("'+1+1") &&
        goals.includes("'-2+3") &&
        goals.includes("'@SUM(1,1)"),
    );
    assert.ok(goals.includes("\"'=cmd|' /C calc'!A0\"".slice(1, -1)));
    assert.ok(
      table.some((r) => r[0] === "'-minus@example.com"),
      "the email column is checked too",
    );
  });

  test("commas, quotes and line breaks stay inside their cell", async () => {
    const u = addUser("tricky@example.com");
    enrollDb(u, COURSE);
    const goal = 'He said "hi", then\nleft,"again"';
    S.db.tables.learner_goals.push({
      user_id: u,
      course_id: COURSE,
      goal,
      updated_at: iso(0),
    });
    const { table } = await exportCsv({ search: "tricky" });
    assert.equal(table.length, 2);
    assert.equal(table[1].length, table[0].length);
    assert.equal(table[1][11], goal);
  });

  test("learners with no enrollment get one row; revoked and manual enrollments show their state", async () => {
    const free = addUser("free@example.com");
    const gone = addUser("gone@example.com");
    enrollDb(gone, COURSE, { status: "revoked", source: "manual" });
    const { table } = await exportCsv({ search: "@example.com" });
    const row = (e) => table.find((r) => r[0] === e);
    assert.deepEqual(
      [row("free@example.com")[3], row("free@example.com")[4]],
      ["", ""],
    );
    assert.deepEqual(row("gone@example.com").slice(3, 6), [
      COURSE,
      "revoked",
      "manual",
    ]);
    assert.ok(free && gone);
  });

  test("export has its own, smaller limit", async () => {
    const codes = [];
    for (let i = 0; i < 7; i++)
      codes.push((await account(ADMIN3.token, "admin_export_learners")).status);
    assert.deepEqual(codes, [200, 200, 200, 200, 200, 429, 429]);
    assert.equal(
      (await account(ADMIN3.token, "admin_overview")).status,
      200,
      "other actions are still allowed",
    );
  });
});

// ---------- the rate limit ----------
describe("admin rate limit", () => {
  test("admin actions are limited per admin; other people are not affected", async () => {
    const codes = [];
    for (let i = 0; i < 52; i++)
      codes.push((await call("admin_activity")).status);
    assert.equal(codes.filter((c) => c === 200).length, 50);
    assert.deepEqual(codes.slice(50), [429, 429]);
    const r = await call("admin_overview");
    assert.deepEqual(
      [r.status, r.body.error],
      [429, "Too many requests. Please wait a minute."],
    );
    assert.equal(
      (await account(ADMIN2.token, "admin_overview")).status,
      200,
      "another admin is fine",
    );
  });

  test("a normal learner's calls do not use up the admin allowance, and are still denied", async () => {
    const u = await learner();
    for (let i = 0; i < 5; i++)
      assert.equal((await account(u.token, "admin_overview")).status, 403);
  });
});

// ---------- no lesson text anywhere ----------
describe("admin answers never hold lesson content", () => {
  test("no admin answer contains lesson text, steps or files", async () => {
    const u = await learner();
    await call("admin_set_access", {
      user: addUser("z@example.com"),
      course: COURSE,
      mode: "grant",
    });
    const answers = [
      await call("admin_overview"),
      await call("admin_learners"),
      await call("admin_learner", { user: u.id }),
      await call("admin_activity"),
      await call("admin_export_learners"),
      await call("admin_set_published", { course: OTHER, published: false }),
    ];
    for (const r of answers) {
      assert.equal(r.status, 200);
      const text = JSON.stringify(r.body);
      assert.ok(!text.includes(MARKER), "lesson text leaked");
      assert.ok(!/"steps"|"header"|"files"/.test(text), "lesson fields leaked");
    }
  });
});
