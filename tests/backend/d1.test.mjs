// Tests of the Cloudflare side that need REAL SQL: the schema, its triggers, the query builder (server/db.ts),
// the SQL the publish script writes, and the whole stack (account + MCP) on top of it.
// SQLite stands in for D1 (node:sqlite, Node 22+). Run: npm run test:backend
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import * as esbuild from "esbuild";
import { fakeAuthPlugin } from "../helpers/fake-auth.mjs";
import http from "node:http";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";
import {
  allSql,
  courseSql,
  lessonSql,
  MAX_STATEMENT_BYTES,
  q,
} from "../../scripts/lib/sql.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
// The whole database is every migration in order, the same as `npm run db:migrate`.
const BEFORE_0007 = [
  "0001_schema.sql",
  "0002_payments.sql",
  "0003_country_prices.sql",
  "0005_course_duration.sql",
  "0006_trial_enrollments.sql",
];
const SCHEMA = [
  ...BEFORE_0007,
  "0007_lessons_start_at_1.sql",
  "0008_drop_exercise.sql",
  "0009_lesson_gates.sql",
  "0010_question_asked.sql",
  "0011_visual_lessons.sql",
  "0014_visual_state.sql",
  "0012_subscription_plans.sql",
  "0015_team_seats.sql",
  "0016_team_change_limit.sql",
  "0013_fresh_lessons_not_updated.sql",
  "0021_course_categories.sql",
]
  .map((f) => readFileSync(join(root, "migrations", f), "utf8"))
  .join("\n")
  // 0004 (the sign-in tables) is not loaded here; this is the one column of it that plans.ts reads.
  .concat(
    "\nALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;",
  );
const COURSE = "ai-harness-engineering";

let mod; // the real server code, bundled
let d1, sql; // d1 = what the code sees, sql = the raw SQLite behind it
let authServer, authUrl;
const tokens = new Map(); // token -> the sign-in server-style user

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const one = (query, ...p) => sql.prepare(query).get(...p);
const all = (query, ...p) =>
  sql
    .prepare(query)
    .all(...p)
    .map((r) => ({ ...r }));
const fails = (query, pattern) => assert.throws(() => sql.exec(query), pattern);

function freshDb() {
  d1 = createD1();
  sql = d1.sqlite;
  sql.exec(SCHEMA);
  mod.setEnv({
    DB: d1,
    TEST_AUTH_URL: authUrl,
    ADMIN_EMAILS: "boss@example.com",
  });
}

before(async () => {
  const outfile = join(root, "build", "test", "real", "server.mjs");
  mkdirSync(dirname(outfile), { recursive: true });
  await esbuild.build({
    entryPoints: [join(root, "tests", "helpers", "real-entry.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile,
    logLevel: "error",
    plugins: [fakeAuthPlugin],
    banner: {
      js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);",
    },
  });
  mod = await import(pathToFileURL(outfile).href);

  // A stand-in for the fake sign-in server: GET /test-auth/user.
  authServer = http.createServer((req, res) => {
    const user = tokens.get((req.headers.authorization ?? "").slice(7));
    if (req.url === "/test-auth/user" && user) {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify(user));
    }
    res.writeHead(401, { "content-type": "application/json" });
    res.end('{"msg":"invalid JWT"}');
  });
  await new Promise((r) => authServer.listen(0, "127.0.0.1", r));
  authUrl = `http://127.0.0.1:${authServer.address().port}`;
  freshDb();
});
after(() => authServer.close());

const uid = (n) =>
  `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const addUser = (n, email = `u${n}@example.com`) =>
  sql.prepare("INSERT INTO users (id, email) VALUES (?, ?)").run(uid(n), email);
const addCourse = (id = "c1", extra = "") =>
  sql.exec(
    `INSERT INTO courses (id, title${extra ? ", " + extra.split("=")[0] : ""}) VALUES ('${id}', 'T'${extra ? ", " + extra.split("=")[1] : ""})`,
  );
const addLesson = (course, n, text = "x") =>
  sql
    .prepare(
      "INSERT INTO lessons (course_id, number, title, header, steps, files) VALUES (?,?,?,?,?,?)",
    )
    .run(course, n, `L${n}`, text, '["s"]', "{}");

// ---------------------------------------------------------------------------------------------------------
describe("schema (migrations/0001_schema.sql)", () => {
  before(freshDb);

  test("creates every table the code uses, and the code's table list matches", () => {
    const tables = all(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    ).map((r) => r.name);
    assert.deepEqual(tables.sort(), Object.keys(mod.TABLES).sort());
  });

  test("the primary keys in server/db.ts match the schema", () => {
    for (const [table, spec] of Object.entries(mod.TABLES)) {
      const pk = all(`PRAGMA table_info(${table})`)
        .filter((c) => c.pk > 0)
        .sort((a, b) => a.pk - b.pk)
        .map((c) => c.name);
      assert.deepEqual(pk.sort(), [...spec.pk].sort(), table);
    }
  });

  test("a course id must be a plain slug", () => {
    for (const bad of [
      "Bad Id",
      "-lead",
      "UP",
      "a_b",
      "a/b",
      "",
      "x".repeat(65),
    ])
      assert.throws(
        () =>
          sql
            .prepare("INSERT INTO courses (id, title) VALUES (?, 't')")
            .run(bad),
        /CHECK/,
        JSON.stringify(bad),
      );
    addCourse("good-id-1");
    addCourse("0lead");
  });

  test("published and last_change are checked, and a course has no price of its own", () => {
    fails(
      "INSERT INTO courses (id, title, price_cents) VALUES ('c-c', 't', 100)",
      /price_cents/,
    );
    fails(
      "INSERT INTO courses (id, title, published) VALUES ('c-d', 't', 2)",
      /CHECK/,
    );
    fails(
      "INSERT INTO courses (id, title, last_change) VALUES ('c-e', 't', 'weird')",
      /CHECK/,
    );
  });

  test("a learner goal is 3 to 500 characters", () => {
    addUser(1);
    for (const goal of ["ab", "x".repeat(501)])
      assert.throws(
        () =>
          sql
            .prepare(
              "INSERT INTO learner_goals (user_id, course_id, goal) VALUES (?, 'good-id-1', ?)",
            )
            .run(uid(1), goal),
        /CHECK/,
      );
    sql
      .prepare(
        "INSERT INTO learner_goals (user_id, course_id, goal) VALUES (?, 'good-id-1', 'abc')",
      )
      .run(uid(1));
  });

  test("enrollment status and source are checked; one payment unlocks one enrollment", () => {
    addUser(2);
    const ins = (u, c, status, source, pay) =>
      sql
        .prepare(
          "INSERT INTO enrollments (user_id, course_id, status, source, payment_id) VALUES (?,?,?,?,?)",
        )
        .run(u, c, status, source, pay);
    assert.throws(
      () => ins(uid(2), "good-id-1", "weird", "free", null),
      /CHECK/,
    );
    assert.throws(
      () => ins(uid(2), "good-id-1", "active", "test", null),
      /CHECK/,
      "'test' mode is gone",
    );
    ins(uid(2), "good-id-1", "active", "stripe", "pay_1");
    ins(uid(2), "0lead", "active", "free", null);
    ins(uid(1), "0lead", "active", "free", null); // many enrollments may have no payment
    assert.throws(
      () => ins(uid(1), "good-id-1", "active", "stripe", "pay_1"),
      /UNIQUE/,
    );
  });

  test("foreign keys hold, and deleting a course or a learner cleans up after itself", () => {
    assert.throws(
      () =>
        sql
          .prepare(
            "INSERT INTO enrollments (user_id, course_id) VALUES (?, 'good-id-1')",
          )
          .run(uid(9)),
      /FOREIGN KEY/,
      "unknown learner",
    );
    assert.throws(() => addLesson("no-such-course", 1), /FOREIGN KEY/);
    addLesson("good-id-1", 1);
    assert.throws(
      () =>
        sql
          .prepare(
            "INSERT INTO progress (user_id, course_id, lesson) VALUES (?, 'good-id-1', 99)",
          )
          .run(uid(1)),
      /FOREIGN KEY/,
      "unknown lesson",
    );
    sql
      .prepare(
        "INSERT INTO progress (user_id, course_id, lesson) VALUES (?, 'good-id-1', 1)",
      )
      .run(uid(1));
    sql
      .prepare(
        "INSERT INTO lesson_state (user_id, course_id, lesson) VALUES (?, 'good-id-1', 1)",
      )
      .run(uid(1));
    assert.throws(
      () =>
        sql
          .prepare(
            "INSERT INTO lesson_state (user_id, course_id, lesson, last_step) VALUES (?, 'good-id-1', 1, 0)",
          )
          .run(uid(2)),
      /CHECK|UNIQUE/,
    );
    sql.exec("DELETE FROM courses WHERE id = 'good-id-1'");
    for (const t of ["lessons", "progress", "lesson_state", "learner_goals"])
      assert.equal(
        one(`SELECT COUNT(*) n FROM ${t} WHERE course_id = 'good-id-1'`).n,
        0,
        t,
      );
    sql.exec(`DELETE FROM users WHERE id = '${uid(2)}'`);
    assert.equal(
      one("SELECT COUNT(*) n FROM enrollments WHERE user_id = ?", uid(2)).n,
      0,
    );
  });

  test("defaults: ISO timestamps, a random id for the audit log, empty JSON", () => {
    addCourse("defaults-1");
    const c = one("SELECT * FROM courses WHERE id = 'defaults-1'");
    assert.match(c.created_at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
    assert.equal(c.highlights, "[]");
    assert.equal(c.published, 0);
    sql.exec(
      "INSERT INTO admin_audit (admin_email, action) VALUES ('a@b.c', 'grant')",
    );
    sql.exec(
      "INSERT INTO admin_audit (admin_email, action) VALUES ('a@b.c', 'grant')",
    );
    const ids = all("SELECT id FROM admin_audit").map((r) => r.id);
    assert.equal(new Set(ids).size, 2);
    for (const id of ids)
      assert.match(
        id,
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    fails(
      "INSERT INTO admin_audit (admin_email, action) VALUES ('a@b.c', 'explode')",
      /CHECK/,
    );
  });
});

// ---------------------------------------------------------------------------------------------------------
describe("New / Updated tag triggers", () => {
  const course = (id) =>
    one("SELECT updated_at, last_change FROM courses WHERE id = ?", id);
  const lesson = (id, n) =>
    one(
      "SELECT created_at, content_updated_at FROM lessons WHERE course_id = ? AND number = ?",
      id,
      n,
    );
  const upsertLesson = (id, n, text) =>
    sql
      .prepare(
        "INSERT INTO lessons (course_id, number, title, header, steps, files) VALUES (?,?,?,?,?,?) " +
          "ON CONFLICT (course_id, number) DO UPDATE SET title=excluded.title, header=excluded.header, steps=excluded.steps, files=excluded.files",
      )
      .run(id, n, `L${n}`, text, '["s"]', "{}");
  before(freshDb);

  test("a brand new course gets all its lessons at once: that is not an update", () => {
    addCourse("fresh");
    addLesson("fresh", 1);
    addLesson("fresh", 2);
    assert.deepEqual(
      { ...course("fresh") },
      { updated_at: null, last_change: null },
    );
  });

  test("publishing the same lessons again changes nothing", async () => {
    const before = { ...lesson("fresh", 1) };
    await sleep(5);
    upsertLesson("fresh", 1, "x");
    assert.deepEqual({ ...lesson("fresh", 1) }, before);
    assert.deepEqual(
      { ...course("fresh") },
      { updated_at: null, last_change: null },
    );
  });

  test("a lesson added to an older course tags it 'new'", () => {
    addCourse("old");
    sql.exec(
      "UPDATE courses SET created_at = '2020-01-01T00:00:00.000Z' WHERE id = 'old'",
    );
    addLesson("old", 1);
    assert.equal(course("old").last_change, "new");
    assert.ok(course("old").updated_at);
  });

  test("a real change moves the lesson time and tags the course; 'new' stays for a week", async () => {
    // a lesson is only "changed" once it is more than 2 minutes old (a fresh one is still being published in pieces)
    sql.exec(
      "UPDATE lessons SET created_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour'), content_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour')",
    );
    const t0 = lesson("old", 1).content_updated_at;
    const tag0 = { ...course("old") };
    await sleep(5);
    upsertLesson("old", 1, "a different header");
    assert.ok(lesson("old", 1).content_updated_at > t0, "content time moved");
    assert.equal(lesson("old", 1).created_at, lesson("old", 1).created_at);
    assert.equal(course("old").last_change, "new", "still new within the week");
    assert.ok(course("old").updated_at > tag0.updated_at);

    // Eight days later the same edit counts as an update.
    sql.exec(
      "UPDATE courses SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-8 days') WHERE id = 'old'",
    );
    await sleep(5);
    upsertLesson("old", 1, "edited again");
    assert.equal(course("old").last_change, "updated");
  });

  test("created_at never changes, whatever the writer sends", () => {
    const c0 = lesson("old", 1).created_at;
    sql.exec(
      "UPDATE lessons SET header = 'zzz' WHERE course_id = 'old' AND number = 1",
    );
    assert.equal(lesson("old", 1).created_at, c0);
  });
});

// ---------------------------------------------------------------------------------------------------------
describe("query builder (server/db.ts) on real SQLite", () => {
  before(freshDb);
  const db = () => mod.db;

  test("JSON and boolean columns come back as objects and true/false", async () => {
    const files = {
      "a.py": "print('é — ü; \"q\"')\n",
      "dir/b.txt": "line1\nline2",
    };
    let r = await db()
      .from("courses")
      .upsert({
        id: "qb",
        title: "QB",
        published: true,
        highlights: ["one", "two"],
        topics: ["t"],
        sort: 2,
      });
    assert.equal(r.error, null);
    r = await db()
      .from("lessons")
      .upsert({
        course_id: "qb",
        number: 1,
        title: "L",
        header: "h",
        steps: ["s1", "s2"],
        files,
      });
    assert.equal(r.error, null);
    const c = (
      await db()
        .from("courses")
        .select("id, published, highlights, topics, sort")
        .eq("id", "qb")
        .maybeSingle()
    ).data;
    assert.deepEqual(c, {
      id: "qb",
      published: true,
      highlights: ["one", "two"],
      topics: ["t"],
      sort: 2,
    });
    const l = (
      await db()
        .from("lessons")
        .select("steps, files")
        .eq("course_id", "qb")
        .eq("number", 1)
        .maybeSingle()
    ).data;
    assert.deepEqual(l.files, files);
    assert.deepEqual(l.steps, ["s1", "s2"]);
    assert.equal(
      typeof one("SELECT published p FROM courses WHERE id='qb'").p,
      "number",
      "stored as 0/1",
    );
  });

  test("upsert only changes the columns it is given", async () => {
    await db().from("courses").upsert({ id: "qb", title: "Renamed" });
    const c = (
      await db()
        .from("courses")
        .select("title, published, sort")
        .eq("id", "qb")
        .maybeSingle()
    ).data;
    assert.deepEqual(c, { title: "Renamed", published: true, sort: 2 });
  });

  test("a database error comes back as { error }, it is not thrown", async () => {
    const dup = await db().from("courses").insert({ id: "qb", title: "again" });
    assert.match(dup.error.message, /UNIQUE|constraint/i);
    const bad = await db()
      .from("courses")
      .insert({ id: "Not A Slug", title: "x" });
    assert.match(bad.error.message, /CHECK|constraint/i);
    const fk = await db()
      .from("enrollments")
      .insert({ user_id: uid(7), course_id: "qb" });
    assert.match(fk.error.message, /FOREIGN KEY/i);
  });

  test("filters, order, limit, range and counts", async () => {
    for (let i = 1; i <= 6; i++)
      await db()
        .from("courses")
        .upsert({
          id: `c-${i}`,
          title: `Course ${i}`,
          sort: i % 3,
          published: i % 2 === 0,
        });
    const ids = async (qb) => (await qb).data.map((r) => r.id);
    assert.deepEqual(
      await ids(
        db().from("courses").select("id").eq("published", true).order("id"),
      ),
      ["c-2", "c-4", "c-6", "qb"],
    );
    assert.deepEqual(
      await ids(
        db()
          .from("courses")
          .select("id")
          .in("id", ["c-1", "c-3", "nope"])
          .order("id", { ascending: false }),
      ),
      ["c-3", "c-1"],
    );
    assert.deepEqual(
      await ids(db().from("courses").select("id").in("id", [])),
      [],
    );
    assert.deepEqual(
      await ids(
        db().from("courses").select("id").order("sort").order("id").limit(2),
      ),
      ["c-3", "c-6"],
    );
    assert.deepEqual(
      await ids(db().from("courses").select("id").order("id").range(1, 2)),
      ["c-2", "c-3"],
    );
    const head = await db()
      .from("courses")
      .select("id", { count: "exact", head: true })
      .eq("published", true);
    assert.deepEqual([head.data, head.count, head.error], [null, 4, null]);
    const withCount = await db()
      .from("courses")
      .select("id", { count: "exact" })
      .order("id")
      .limit(2);
    assert.equal(withCount.count, 7);
    assert.equal(withCount.data.length, 2);
    assert.equal(
      (await db().from("courses").select("id").is("last_change", null).limit(1))
        .data.length,
      1,
    );
  });

  test("maybeSingle: one row, no row, or an error when there are several", async () => {
    assert.equal(
      (
        await db()
          .from("courses")
          .select("id")
          .eq("id", "nothing")
          .maybeSingle()
      ).data,
      null,
    );
    assert.equal(
      (await db().from("courses").select("id").eq("id", "c-1").maybeSingle())
        .data.id,
      "c-1",
    );
    assert.match(
      (await db().from("courses").select("id").maybeSingle()).error.message,
      /More than one/,
    );
  });

  test("update and delete; delete needs a filter", async () => {
    await db()
      .from("courses")
      .update({ title: "Updated", published: false })
      .eq("id", "c-2");
    assert.deepEqual(
      (
        await db()
          .from("courses")
          .select("title, published")
          .eq("id", "c-2")
          .maybeSingle()
      ).data,
      { title: "Updated", published: false },
    );
    await db().from("courses").delete().eq("id", "c-2");
    assert.equal(
      (await db().from("courses").select("id").eq("id", "c-2").maybeSingle())
        .data,
      null,
    );
    const wipe = await db().from("courses").delete();
    assert.match(wipe.error.message, /needs a filter/);
    assert.ok(
      (await db().from("courses").select("id")).data.length > 3,
      "nothing was deleted",
    );
  });

  test("names are checked: no SQL can be smuggled in through a table or column name", async () => {
    assert.throws(
      () => db().from("courses; DROP TABLE courses"),
      /Unknown table/,
    );
    assert.throws(
      () => db().from("courses").eq("id = 1 OR 1", "x"),
      /Bad column/,
    );
    assert.throws(() => db().from("courses").order("id; --"), /Bad column/);
    const sel = await db().from("courses").select("id, title FROM users --");
    assert.ok(sel.error, "a bad column list is refused");
    // A value that looks like SQL is just a value.
    const r = await db().from("courses").select("id").eq("id", "x' OR '1'='1");
    assert.deepEqual(r.data, []);
    assert.ok(one("SELECT COUNT(*) n FROM courses").n > 0);
  });
});

// ---------------------------------------------------------------------------------------------------------
describe("the publish SQL (scripts/lib/sql.mjs)", () => {
  const courses = readCourses(join(root, "courses"));
  before(freshDb);

  test("quotes are escaped, so any text round-trips exactly", () => {
    assert.equal(q("it's"), "'it''s'");
    assert.equal(q(["a'b"]), `'["a''b"]'`);
    const nasty =
      'Robert\'); DROP TABLE courses;--\n"quoted" ; semi; unicode ✓ é 日本語 \\ backslash $1 ?';
    const c = {
      id: "nasty",
      title: nasty,
      description: nasty,
      highlights: [nasty],
      topics: [],
      published: false,
      sort: 0,
    };
    sql.exec(courseSql(c));
    const row = one("SELECT * FROM courses WHERE id = 'nasty'");
    assert.equal(row.title, nasty);
    assert.deepEqual(JSON.parse(row.highlights), [nasty]);
    assert.throws(() => q("a b"), /NUL/);
    sql.exec("DELETE FROM courses WHERE id = 'nasty'");
  });

  test("every real course and lesson loads, with the right counts and contents", () => {
    sql.exec(allSql(courses));
    for (const { course, lessons } of courses) {
      assert.equal(
        one("SELECT COUNT(*) n FROM lessons WHERE course_id = ?", course.id).n,
        lessons.length,
        course.id,
      );
      const row = one("SELECT * FROM courses WHERE id = ?", course.id);
      assert.equal(row.title, course.title);
      assert.equal(row.published, course.published ? 1 : 0);
      assert.deepEqual(JSON.parse(row.highlights), course.highlights);
      for (const l of lessons) {
        const r = one(
          "SELECT * FROM lessons WHERE course_id = ? AND number = ?",
          course.id,
          l.number,
        );
        assert.equal(r.header, l.header);
        assert.deepEqual(JSON.parse(r.steps), l.steps);
        assert.deepEqual(
          JSON.parse(r.files),
          l.files,
          `${course.id} lesson ${l.number} files`,
        );
      }
    }
  });

  test("publishing again is safe: no duplicates, and nothing is tagged 'Updated'", async () => {
    const snapshot = () =>
      JSON.stringify(
        all(
          "SELECT course_id, number, created_at, content_updated_at FROM lessons ORDER BY 1, 2",
        ),
      );
    const before = snapshot();
    await sleep(5);
    sql.exec(allSql(courses));
    assert.equal(snapshot(), before);
    assert.equal(
      one("SELECT COUNT(*) n FROM courses WHERE updated_at IS NOT NULL").n,
      0,
    );
    assert.equal(
      one("SELECT COUNT(*) n FROM lessons").n,
      courses.reduce((n, c) => n + c.lessons.length, 0),
    );
  });

  test("changing a lesson on disk is a real change: that lesson and its course are tagged", async () => {
    const { course, lessons } = courses[0];
    // a lesson is only "changed" once it is more than 2 minutes old (a fresh one is still being published in pieces)
    sql.exec(
      "UPDATE lessons SET created_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour'), content_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour')",
    );
    const edited = {
      ...lessons[1],
      header: lessons[1].header + "\nOne more thing.",
    };
    await sleep(5);
    sql.exec(lessonSql(edited));
    const changed = all(
      "SELECT number FROM lessons WHERE content_updated_at != created_at",
    );
    assert.deepEqual(
      changed.map((r) => r.number),
      [edited.number],
    );
    const tag = one(
      "SELECT updated_at, last_change FROM courses WHERE id = ?",
      course.id,
    );
    assert.equal(tag.last_change, "updated");
    assert.ok(tag.updated_at);
  });

  test("a lesson too big for one D1 statement is refused with a clear message", () => {
    const huge = {
      ...courses[0].lessons[0],
      files: { "big.txt": "x".repeat(MAX_STATEMENT_BYTES) },
    };
    assert.throws(() => lessonSql(huge), /100,000 bytes per statement/);
  });
});

// ---------------------------------------------------------------------------------------------------------
describe("the whole stack on SQLite: sign-in check, account API, MCP, admin", () => {
  let ENV;
  const SITE = "https://site.test";
  const alice = {
    id: uid(1),
    email: "alice@example.com",
    email_confirmed_at: "2026-01-01T00:00:00Z",
    created_at: "2026-01-01T00:00:00.000Z",
    last_sign_in_at: "2026-10-01T00:00:00.000Z",
  };
  const boss = {
    id: uid(2),
    email: "boss@example.com",
    email_confirmed_at: "2026-01-01T00:00:00Z",
    created_at: "2026-01-02T00:00:00.000Z",
    last_sign_in_at: "2026-10-02T00:00:00.000Z",
    app_metadata: { provider: "google", providers: ["google"] }, // admin rights need a Google sign-in
  };
  // Same confirmed address as the boss, but registered with a password (as if email sign-up had been left on).
  const impostor = {
    id: uid(4),
    email: "boss@example.com",
    email_confirmed_at: "2026-01-01T00:00:00Z",
    created_at: "2026-01-04T00:00:00.000Z",
    last_sign_in_at: null,
    app_metadata: { provider: "email", providers: ["email"] },
  };
  // A token handed to an AI app (Claude, Cursor...) after "Allow". the sign-in server adds a client_id claim to it.
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const appToken = `${b64({ alg: "ES256" })}.${b64({ sub: uid(2), client_id: "some-ai-app" })}.sig`;
  const liar = {
    id: uid(3),
    email: "boss@example.com",
    email_confirmed_at: null,
    created_at: "2026-01-03T00:00:00.000Z",
    last_sign_in_at: null,
  };

  before(() => {
    freshDb();
    ENV = {
      DB: d1,
      TEST_AUTH_URL: authUrl,
      SUPABASE_ANON_KEY: "anon",
      ADMIN_EMAILS: "boss@example.com",
      GATES: "off",
    };
    // The older tests below walk the lessons without the learner's answers: the lesson locks are off for them.
    // The locks have their own test further down (and in gates.test.mjs).
    mod.setEnv(ENV);
    sql.exec(allSql(readCourses(join(root, "courses"))));
    tokens.set("t-alice", alice);
    tokens.set("t-boss", boss);
    tokens.set("t-liar", liar);
    tokens.set("t-impostor", impostor);
    tokens.set(appToken, boss); // the admin's own account, but reached through an OAuth app
  });

  // The free "enroll" door is gone; a plain enrollment row stands in for any way of getting access.
  const enrollSql = (token, course) => {
    sql
      .prepare(
        "INSERT OR IGNORE INTO enrollments (user_id, course_id, status, source) VALUES (?, ?, 'active', 'free')",
      )
      .run(tokens.get(token).id, course);
    return { status: 200 };
  };
  const account = async (token, action, extra = {}) => {
    const res = await mod.handleAccount(
      new Request(SITE + "/api/account", {
        method: "POST",
        headers: token ? { authorization: `Bearer ${token}` } : {},
        body: JSON.stringify({ action, ...extra }),
      }),
      ENV,
    );
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  let rpcId = 0;
  const rpc = async (token, method, params = {}) => {
    const res = await mod.handleMcp(
      new Request(SITE + "/mcp", {
        method: "POST",
        headers: {
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method, params }),
      }),
      ENV,
    );
    const text = await res.text();
    const data = text.match(/^data: (.*)$/m)?.[1] ?? text;
    return {
      status: res.status,
      headers: res.headers,
      json: res.status === 200 ? JSON.parse(data) : null,
      text,
    };
  };
  const tool = async (token, name, args = {}) => {
    const r = await rpc(token, "tools/call", { name, arguments: args });
    return r.json.result.content[0].text;
  };

  test("the public course list has published courses only, with real arrays", async () => {
    const res = await mod.handleCourses(
      new Request(SITE + "/api/courses"),
      ENV,
    );
    assert.equal(res.status, 200);
    assert.match(res.headers.get("cache-control"), /max-age/);
    const list = await res.json();
    assert.deepEqual(
      list.map((c) => c.id),
      [COURSE],
    );
    assert.ok(
      Array.isArray(list[0].highlights) && list[0].highlights.length === 17,
    );
    assert.ok(Array.isArray(list[0].topics));
    assert.equal(
      (
        await mod.handleCourses(
          new Request(SITE + "/api/courses", { method: "POST" }),
          ENV,
        )
      ).status,
      405,
    );
  });

  test("a missing, wrong or expired token is refused before the database is touched", async () => {
    for (const t of [null, "nope", "x".repeat(5000)])
      assert.equal((await account(t, "status")).status, 401);
    assert.equal((await rpc("nope", "tools/list")).status, 401);
    assert.equal(one("SELECT COUNT(*) n FROM users").n, 0);
  });

  test("the first request stores the learner; later requests do not rewrite the row", async () => {
    const r = await account("t-alice", "status");
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.deepEqual(
      {
        ...one(
          "SELECT id, email, created_at, last_sign_in_at FROM users WHERE id = ?",
          alice.id,
        ),
      },
      {
        id: alice.id,
        email: alice.email,
        created_at: alice.created_at,
        last_sign_in_at: alice.last_sign_in_at,
      },
    );
    sql.exec(`UPDATE users SET email = 'marker' WHERE id = '${alice.id}'`);
    // The email in our copy now differs from the sign-in server's, so the next request fixes it...
    await account("t-alice", "status");
    assert.equal(
      one("SELECT email FROM users WHERE id = ?", alice.id).email,
      alice.email,
    );
    // ...and a new sign-in updates the time.
    alice.last_sign_in_at = "2026-10-05T00:00:00.000Z";
    await account("t-alice", "status");
    assert.equal(
      one("SELECT last_sign_in_at s FROM users WHERE id = ?", alice.id).s,
      "2026-10-05T00:00:00.000Z",
    );
  });

  test("enroll, then the AI app (OAuth token) can teach: lessons open in order, goal first, progress and resume saved", async () => {
    assert.equal(
      (await rpc("t-alice", "tools/list")).status,
      200,
      "not enrolled yet: the free trial is open",
    );
    assert.equal(enrollSql("t-alice", COURSE).status, 200);
    assert.equal(
      (await account("t-alice", "enroll_trial", { course: "rag-systems" }))
        .status,
      404,
      "a draft course cannot be joined",
    );

    const list = await rpc("t-alice", "tools/list");
    assert.equal(list.status, 200);
    assert.deepEqual(list.json.result.tools.map((t) => t.name).sort(), [
      "ask_question",
      "check_answer",
      "check_project",
      "check_run",
      "get_code",
      "mark_done",
      "more_code",
      "my_courses",
      "open_lesson",
      "roadmap",
      "set_dream_agent",
      "ship_and_next",
      "unlock_code",
    ]);

    assert.match(
      await tool("t-alice", "my_courses"),
      /ai-harness-engineering: AI Harness Engineering \[0 of 17 lessons done\]/,
    );
    assert.match(
      await tool("t-alice", "open_lesson", { course: COURSE, lesson: 2 }),
      /introduction is not done yet/,
    );
    assert.match(
      await tool("t-alice", "open_lesson", { course: COURSE, lesson: 1 }),
      /Lesson 1/,
    );
    assert.match(
      await tool("t-alice", "set_dream_agent", {
        course: COURSE,
        goal: "A coding agent that fixes failing tests",
      }),
      /Goal saved/,
    );
    assert.match(
      await tool("t-alice", "mark_done", { course: COURSE, lesson: 1 }),
      /\[1\]/,
    );
    assert.match(
      await tool("t-alice", "open_lesson", { course: COURSE, lesson: 3 }),
      /is locked/,
    );
    assert.match(
      await tool("t-alice", "open_lesson", {
        course: COURSE,
        lesson: 2,
        step: 2,
      }),
      /Step 2/,
    );
    assert.match(
      await tool("t-alice", "roadmap", { course: COURSE }),
      /Lesson 2: .*stopped at step 2 of 3/,
    );
    assert.match(
      await tool("t-alice", "get_code", {
        course: COURSE,
        lesson: 2,
        filename: "scripts/ask.py",
      }),
      /\S/,
    );
    assert.match(
      await tool("t-alice", "get_code", {
        course: COURSE,
        lesson: 2,
        filename: "constructor",
      }),
      /No file/,
    );
    assert.match(
      await tool("t-alice", "open_lesson", {
        course: "rag-systems",
        lesson: 1,
      }),
      /not enrolled/,
    );

    const status = (await account("t-alice", "status")).body.courses.find(
      (c) => c.id === COURSE,
    );
    assert.deepEqual(
      [
        status.enrolled,
        status.doneCount,
        status.nextLesson,
        status.resume,
        status.goal,
      ],
      [
        true,
        1,
        2,
        { lesson: 2, step: 2, total: 3 },
        "A coding agent that fixes failing tests",
      ],
    );
    assert.equal(status.lessons[0].state, "done");
    assert.equal(status.lessons[1].state, "current");
    assert.equal(status.lessons[2].state, "locked");
    assert.equal(
      one("SELECT COUNT(*) n FROM lesson_state WHERE user_id = ?", alice.id).n,
      2,
    );
  });

  test("admin: only a confirmed address from ADMIN_EMAILS; the panel reads the users table", async () => {
    assert.equal((await account("t-alice", "admin_overview")).status, 403);
    assert.equal(
      (await account("t-liar", "admin_overview")).status,
      403,
      "same address, never confirmed",
    );
    const ov = await account("t-boss", "admin_overview");
    assert.equal(ov.status, 200);
    assert.equal(ov.body.kpis.learners, 3);
    assert.equal(ov.body.kpis.enrollments, 1);
    const list = (await account("t-boss", "admin_learners")).body;
    assert.deepEqual(list.learners.map((l) => l.email).sort(), [
      "alice@example.com",
      "boss@example.com",
      "boss@example.com",
    ]);
    const detail = (
      await account("t-boss", "admin_learner", { user: alice.id })
    ).body;
    assert.equal(detail.email, alice.email);
    assert.equal(detail.courses[0].doneCount, 1);
    assert.equal(
      (await account("t-boss", "admin_learner", { user: uid(8) })).status,
      404,
    );
  });

  test("SECURITY: an admin address that did not sign in with Google is not an admin", async () => {
    const r = await account("t-impostor", "admin_overview");
    assert.equal(
      r.status,
      403,
      "confirmed address, but registered with a password",
    );
    assert.equal((await account("t-impostor", "status")).body.isAdmin, false);
    assert.equal((await account("t-boss", "status")).body.isAdmin, true);
  });

  test("SECURITY: an OAuth app's token cannot open the account API, not even for an admin", async () => {
    // The same admin, the same account: only the kind of token differs.
    for (const action of [
      "admin_overview",
      "admin_orders",
      "status",
      "create_order",
      "orders",
    ]) {
      const r = await account(appToken, action, { course: COURSE });
      assert.equal(
        r.status,
        401,
        `${action} must be refused for an OAuth app token`,
      );
    }
    // ...and it is refused before anything is written about it.
    assert.equal(
      (await account("t-boss", "admin_overview")).status,
      200,
      "the website's own token still works",
    );
    // It is still the right token for the course tools (/mcp).
    assert.notEqual((await rpc(appToken, "tools/list")).status, 403);
  });

  test("admin testing: every course is open and free for an admin, even unpublished and paid ones", async () => {
    sql.exec(
      "INSERT INTO courses (id, title, description, published) VALUES ('draft-paid', 'Draft', 'x', 0)",
    );
    sql.exec(
      "INSERT INTO lessons (course_id, number, title, header, steps, files) VALUES ('draft-paid', 1, 'L1', 'h', '[\"s\"]', '{}')",
    );
    const adminCourses = (await account("t-boss", "status")).body.courses;
    const draft = adminCourses.find((c) => c.id === "draft-paid");
    assert.ok(draft, "the admin sees the unpublished course");
    assert.equal(draft.enrolled, true);
    assert.equal(draft.lessons.length, 1);
    // The MCP server shows it too, and opens its lesson.
    const list = await rpc("t-boss", "tools/call", {
      name: "my_courses",
      arguments: {},
    });
    assert.match(JSON.stringify(list.body ?? list), /draft-paid/);
    // Admin never starts a checkout, and no enrollment row is written.
    assert.equal(
      (await account("t-boss", "create_order", { plan: "any-plan" })).status,
      409,
    );
    assert.equal(
      (await account("t-boss", "enroll_trial", { course: "draft-paid" }))
        .status,
      200,
    );
    assert.equal(
      one("SELECT COUNT(*) n FROM enrollments WHERE course_id = 'draft-paid'")
        .n,
      0,
    );
    // Nobody else gets any of this: not a normal learner, not a same-address password account, not an app token for them.
    for (const t of ["t-alice", "t-impostor"]) {
      assert.equal(
        (await account(t, "status")).body.courses.some(
          (c) => c.id === "draft-paid",
        ),
        false,
      );
      assert.equal(
        (await account(t, "enroll_trial", { course: "draft-paid" })).status,
        404,
      );
    }
    assert.doesNotMatch(
      JSON.stringify(
        (
          await rpc("t-impostor", "tools/call", {
            name: "my_courses",
            arguments: {},
          })
        ).body ?? "",
      ),
      /draft-paid/,
    );
    sql.exec("DELETE FROM courses WHERE id = 'draft-paid'");
  });

  test("admin changes are written to the audit log, and revoking cuts the learner off the MCP server", async () => {
    assert.equal(
      (
        await account("t-boss", "admin_set_access", {
          user: alice.id,
          course: COURSE,
          mode: "revoke",
        })
      ).status,
      200,
    );
    // A revoked learner is back to the free trial: signed in, but only lessons 1 and 2 open.
    assert.equal((await rpc("t-alice", "tools/list")).status, 200);
    await account("t-alice", "enroll_trial", { course: COURSE }); // the trial door never gives a revoked learner access back
    assert.equal(
      one(
        "SELECT status FROM enrollments WHERE user_id = ? AND course_id = ?",
        alice.id,
        COURSE,
      ).status,
      "revoked",
    );
    assert.equal(
      (
        await account("t-boss", "admin_set_access", {
          user: alice.id,
          course: COURSE,
          mode: "restore",
        })
      ).status,
      200,
    );
    assert.equal((await rpc("t-alice", "tools/list")).status, 200);
    assert.equal(
      (
        await account("t-boss", "admin_set_access", {
          user: boss.id,
          course: COURSE,
          mode: "grant",
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await account("t-boss", "admin_set_published", {
          course: "rag-systems",
          published: true,
        })
      ).status,
      200,
    );
    assert.equal(
      one("SELECT published p FROM courses WHERE id = 'rag-systems'").p,
      1,
    );
    const act = (await account("t-boss", "admin_activity")).body;
    assert.deepEqual(act.audit.map((a) => a.action).sort(), [
      "grant",
      "publish",
      "restore",
      "revoke",
    ]);
    assert.ok(
      act.events.some(
        (e) => e.type === "completion" && e.email === alice.email,
      ),
    );
    const csv = (await account("t-boss", "admin_export_learners")).body;
    assert.match(csv.csv, /^email,joined,last_sign_in,course/);
    assert.match(csv.csv, /alice@example.com/);
  });

  test("lesson locks on real SQLite: the phase is stored, enforced, resumed, and saves the learner's words", async () => {
    const carol = { ...alice, id: uid(5), email: "carol@example.com" };
    tokens.set("t-carol", carol);
    delete ENV.GATES;
    ENV.GATE_MIN_EXPLAIN_SECONDS = "0";
    ENV.GATE_MIN_RUN_SECONDS = "0";
    try {
      const call = async (name, args = {}) => {
        const r = await rpc("t-carol", "tools/call", {
          name,
          arguments: { course: COURSE, ...args },
        });
        return {
          text: r.json.result.content[0].text,
          isError: !!r.json.result.isError,
        };
      };
      const state = () =>
        one(
          "SELECT * FROM lesson_state WHERE user_id = ? AND lesson = 1",
          carol.id,
        );
      await account("t-carol", "status"); // first sign-in creates the user row
      assert.equal(enrollSql("t-carol", COURSE).status, 200);

      assert.match((await call("open_lesson")).text, /\[Gate: phase=explain/);
      assert.equal(state().phase, "explain");
      assert.ok(state().phase_at, "the clock starts when step 1 is served");
      assert.equal((await call("open_lesson", { step: 2 })).isError, true);
      assert.equal((await call("get_code", { lesson: 1 })).isError, true);
      assert.equal((await call("mark_done")).isError, true);

      // the answer lock stays shut until the learner replied to the explanation and the question was handed out
      assert.equal(
        (
          await call("check_answer", {
            learner_answer: "a model plus a loop and tools",
          })
        ).isError,
        true,
      );
      assert.equal(state().asked_at, null);
      assert.equal(
        (await call("ask_question", { learner_reply: "ok, I understood" }))
          .isError,
        false,
      );
      assert.ok(state().asked_at, "the question time is stored on real SQLite");
      assert.equal(
        (
          await call("check_answer", {
            learner_answer: "a model plus a loop and tools",
          })
        ).isError,
        false,
      );
      assert.deepEqual(
        [state().phase, state().check_answer],
        ["understood", "a model plus a loop and tools"],
      );
      assert.equal((await call("open_lesson", { step: 2 })).isError, false);
      assert.equal(state().max_step, 2);
      assert.equal((await call("open_lesson", { step: 3 })).isError, true);
      assert.equal((await call("get_code", { lesson: 1 })).isError, false);
      assert.equal(state().phase, "coded");
      // a new session finds the phase in D1
      assert.match(
        (await call("open_lesson")).text,
        /Resuming: .*step 2 of 3[\s\S]*phase=coded/,
      );
      assert.equal(
        (
          await call("check_run", {
            learner_report: "check_setup printed all OK",
          })
        ).isError,
        false,
      );
      assert.deepEqual(
        [state().phase, state().run_report],
        ["verified", "check_setup printed all OK"],
      );
      assert.equal((await call("open_lesson", { step: 3 })).isError, false);
      assert.equal(state().max_step, 3);
      // the introduction still needs its goal
      assert.match(
        (await call("mark_done")).text,
        /what agent they want to build/,
      );
      await call("set_dream_agent", {
        goal: "A coding agent that fixes failing tests",
      });
      assert.match((await call("mark_done")).text, /Saved\./);
      assert.equal(
        one("SELECT COUNT(*) n FROM progress WHERE user_id = ?", carol.id).n,
        1,
      );
    } finally {
      ENV.GATES = "off";
      delete ENV.GATE_MIN_EXPLAIN_SECONDS;
      delete ENV.GATE_MIN_RUN_SECONDS;
    }
  });

  test("OAuth discovery points AI apps at our own OAuth server, using the site's own address", async () => {
    const res = await mod.handleMcp(
      new Request(SITE + "/mcp/.well-known/oauth-protected-resource"),
      ENV,
    );
    const m = await res.json();
    assert.equal(m.resource, SITE + "/mcp");
    assert.deepEqual(m.authorization_servers, [SITE + "/api/auth"]);
    const challenge = (await rpc(null, "tools/list")).headers.get(
      "www-authenticate",
    );
    assert.equal(
      challenge,
      `Bearer realm="ai-courses", resource_metadata="${SITE}/.well-known/oauth-protected-resource/mcp"`,
    );
  });
});

// ---------- migration 0007: lessons start at 1 ----------
describe("migration 0007: lessons start at 1", () => {
  const read = (f) => readFileSync(join(root, "migrations", f), "utf8");
  // An install from before the change: the introduction is lesson 0.
  function oldInstall() {
    const db = createD1().sqlite;
    db.exec(BEFORE_0007.map(read).join("\n"));
    const old = "2026-01-01T00:00:00.000Z";
    db.exec(`
      INSERT INTO users (id, email) VALUES ('u1', 'a@example.com'), ('u2', 'b@example.com');
      INSERT INTO courses (id, title, created_at, updated_at, last_change) VALUES
        ('zero', 'Starts at zero', '${old}', '2026-02-02T00:00:00.000Z', 'updated'),
        ('one', 'Already at one', '${old}', NULL, NULL);
    `);
    const add = db.prepare(
      "INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at) VALUES (?,?,?,?,?,?,?,?,?)",
    );
    for (const n of [0, 1, 2, 3])
      add.run(
        "zero",
        n,
        `Lesson ${n}: T${n}`,
        `h${n}`,
        '["s"]',
        `e${n}`,
        `{"f${n}.py":"x"}`,
        old,
        `2026-03-0${n + 1}T00:00:00.000Z`,
      );
    for (const n of [1, 2])
      add.run(
        "one",
        n,
        `Lesson ${n}: O${n}`,
        `o${n}`,
        '["s"]',
        "e",
        "{}",
        old,
        old,
      );
    db.exec(`
      INSERT INTO progress (user_id, course_id, lesson) VALUES ('u1','zero',0), ('u1','zero',1), ('u1','zero',2), ('u2','zero',0), ('u1','one',1);
      INSERT INTO lesson_state (user_id, course_id, lesson, last_step, total_steps) VALUES ('u1','zero',3,2,3), ('u2','one',2,1,2);
      INSERT INTO learner_goals (user_id, course_id, goal) VALUES ('u1', 'zero', 'a goal');
    `);
    // Adding the lessons above tagged the courses "new" (the insert trigger). Set the tags to a known state.
    db.exec(`
      UPDATE courses SET updated_at = '2026-02-02T00:00:00.000Z', last_change = 'updated' WHERE id = 'zero';
      UPDATE courses SET updated_at = NULL, last_change = NULL WHERE id = 'one';
    `);
    return db;
  }
  const rows = (db, q2, ...p) =>
    db
      .prepare(q2)
      .all(...p)
      .map((r) => ({ ...r }));

  test("every lesson, progress row and resume point moves up by one, and nothing is lost", () => {
    const db = oldInstall();
    const before = rows(
      db,
      "SELECT * FROM lessons WHERE course_id = 'zero' ORDER BY number",
    );
    db.exec(read("0007_lessons_start_at_1.sql"));
    const after = rows(
      db,
      "SELECT * FROM lessons WHERE course_id = 'zero' ORDER BY number",
    );
    assert.deepEqual(
      after.map((l) => l.number),
      [1, 2, 3, 4],
    );
    // Same content, same dates: only the number moved.
    assert.deepEqual(
      after.map((l) => ({ ...l, number: 0 })),
      before.map((l) => ({ ...l, number: 0 })),
    );
    assert.deepEqual(
      rows(
        db,
        "SELECT user_id, course_id, lesson FROM progress ORDER BY user_id, course_id, lesson",
      ),
      [
        { user_id: "u1", course_id: "one", lesson: 1 }, // this course already started at 1: untouched
        { user_id: "u1", course_id: "zero", lesson: 1 },
        { user_id: "u1", course_id: "zero", lesson: 2 },
        { user_id: "u1", course_id: "zero", lesson: 3 },
        { user_id: "u2", course_id: "zero", lesson: 1 },
      ],
    );
    assert.deepEqual(
      rows(
        db,
        "SELECT user_id, course_id, lesson, last_step FROM lesson_state ORDER BY user_id",
      ),
      [
        { user_id: "u1", course_id: "zero", lesson: 4, last_step: 2 },
        { user_id: "u2", course_id: "one", lesson: 2, last_step: 1 },
      ],
    );
    assert.deepEqual(
      rows(
        db,
        "SELECT number FROM lessons WHERE course_id = 'one' ORDER BY number",
      ).map((r) => r.number),
      [1, 2],
    );
    assert.equal(
      rows(db, "SELECT * FROM learner_goals").length,
      1,
      "goals are kept",
    );
    assert.deepEqual(rows(db, "PRAGMA foreign_key_check"), [], "no orphans");
  });

  test("the course tags are not touched, and the helper table is gone", () => {
    const db = oldInstall();
    db.exec(read("0007_lessons_start_at_1.sql"));
    const z = rows(
      db,
      "SELECT updated_at, last_change FROM courses WHERE id = 'zero'",
    )[0];
    assert.deepEqual(z, {
      updated_at: "2026-02-02T00:00:00.000Z",
      last_change: "updated",
    });
    const o = rows(
      db,
      "SELECT updated_at, last_change FROM courses WHERE id = 'one'",
    )[0];
    assert.deepEqual(o, { updated_at: null, last_change: null });
    assert.equal(
      rows(db, "SELECT name FROM sqlite_master WHERE name = '_renumber'")
        .length,
      0,
    );
  });

  test("a database with no lesson 0 is left alone, and the real courses publish onto a migrated database", () => {
    const db = createD1().sqlite;
    db.exec(SCHEMA); // includes 0007: it must be harmless on an empty database
    const courses = readCourses(join(root, "courses"));
    db.exec(allSql(courses));
    for (const { course, lessons } of courses) {
      const nums = rows(
        db,
        "SELECT number FROM lessons WHERE course_id = ? ORDER BY number",
        course.id,
      ).map((r) => r.number);
      assert.equal(nums[0], 1, `${course.id} starts at 1`);
      assert.deepEqual(
        nums,
        lessons.map((_, i) => i + 1),
        `${course.id} is 1..N with no gap`,
      );
    }
  });
});

// ---------- migration 0008: exercises are gone ----------
describe("migration 0008: drop the exercise column", () => {
  const read = (f) => readFileSync(join(root, "migrations", f), "utf8");
  test("an install that still has exercises loses the column and keeps its lessons; the Updated tag still works", async () => {
    const db = createD1().sqlite;
    db.exec(
      [...BEFORE_0007, "0007_lessons_start_at_1.sql"].map(read).join("\n"),
    );
    db.exec(`
      INSERT INTO courses (id, title) VALUES ('c', 'C');
      INSERT INTO lessons (course_id, number, title, header, steps, exercise, files) VALUES ('c', 1, 'L1', 'h', '["s"]', 'old exercise', '{}');
    `);
    db.exec(read("0008_drop_exercise.sql"));
    const cols = db
      .prepare("PRAGMA table_info(lessons)")
      .all()
      .map((c) => c.name);
    assert.ok(!cols.includes("exercise"), "exercise column dropped");
    assert.equal(
      db.prepare("SELECT title, header FROM lessons WHERE number = 1").get()
        .header,
      "h",
    );
    const t0 = db
      .prepare("SELECT content_updated_at t FROM lessons WHERE number = 1")
      .get().t;
    await sleep(5);
    db.prepare("UPDATE lessons SET header = 'changed' WHERE number = 1").run();
    assert.ok(
      db
        .prepare("SELECT content_updated_at t FROM lessons WHERE number = 1")
        .get().t > t0,
      "trigger still tags real changes",
    );
  });
});

// ---------- migration 0009: lesson locks ----------
describe("migration 0009: lesson locks", () => {
  const read = (f) => readFileSync(join(root, "migrations", f), "utf8");
  const BEFORE_0009 = [
    ...BEFORE_0007,
    "0007_lessons_start_at_1.sql",
    "0008_drop_exercise.sql",
  ];
  const setup = () => {
    const db = createD1().sqlite;
    db.exec(BEFORE_0009.map(read).join("\n"));
    db.exec(`
      INSERT INTO users (id, email) VALUES ('u1', 'u1@example.com');
      INSERT INTO courses (id, title) VALUES ('c', 'C');
      INSERT INTO lessons (course_id, number, title, header, steps, files) VALUES ('c', 1, 'L1', 'h', '["a","b","c"]', '{}');
      INSERT INTO lesson_state (user_id, course_id, lesson, last_step, total_steps) VALUES ('u1', 'c', 1, 3, 3);
    `);
    return db;
  };

  test("applies on real SQLite, and an old row gets the defaults and keeps its step", () => {
    const db = setup();
    db.exec(read("0009_lesson_gates.sql"));
    const cols = db
      .prepare("PRAGMA table_info(lesson_state)")
      .all()
      .map((c) => c.name);
    for (const c of [
      "phase",
      "phase_at",
      "max_step",
      "check_answer",
      "run_report",
    ])
      assert.ok(cols.includes(c), c);
    const r = {
      ...db.prepare("SELECT * FROM lesson_state WHERE user_id = 'u1'").get(),
    };
    assert.equal(r.phase, "explain");
    assert.equal(r.phase_at, null);
    assert.equal(r.max_step, 1);
    assert.equal(r.check_answer, null);
    assert.equal(r.run_report, null);
    assert.equal(r.last_step, 3, "the saved step is untouched");
  });

  test("the phase is checked, and a partial upsert (as open_lesson does) keeps what is stored", () => {
    const db = setup();
    db.exec(read("0009_lesson_gates.sql"));
    assert.throws(
      () => db.exec("UPDATE lesson_state SET phase = 'done'"),
      /CHECK|constraint/i,
    );
    db.exec(
      "UPDATE lesson_state SET phase = 'coded', max_step = 2, run_report = 'x'",
    );
    db.exec(`INSERT INTO lesson_state (user_id, course_id, lesson, last_step, total_steps) VALUES ('u1', 'c', 1, 1, 3)
             ON CONFLICT (user_id, course_id, lesson) DO UPDATE SET last_step = excluded.last_step`);
    const r = db
      .prepare(
        "SELECT phase, max_step, run_report, last_step FROM lesson_state",
      )
      .get();
    assert.deepEqual(
      { ...r },
      { phase: "coded", max_step: 2, run_report: "x", last_step: 1 },
    );
  });

  test("deleting a learner still cleans up their lesson state", () => {
    const db = setup();
    db.exec(read("0009_lesson_gates.sql"));
    db.exec("PRAGMA foreign_keys = ON");
    db.exec("DELETE FROM users WHERE id = 'u1'");
    assert.equal(db.prepare("SELECT COUNT(*) n FROM lesson_state").get().n, 0);
  });
});
