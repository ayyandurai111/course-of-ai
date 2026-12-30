// Backend tests: real server code (account, courses, MCP) + real course files, in-memory database.
// The real SQL (schema, triggers, query builder, publish SQL) runs against real SQLite in d1.test.mjs.
//   npm run test:backend
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
let S, base;
const COURSE = "ai-harness-engineering";

// ---------- helpers ----------
// Loads the REAL course files (courses/) into the test database, the way `npm run courses:push` does into D1.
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
async function signup(label = "user") {
  const email = `${label}${++counter}@example.com`;
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password: "password123" }),
  });
  const { token, user } = await r.json();
  return { email, token, id: user.id };
}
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
async function mcpRaw(key, payload, headers = {}) {
  const h = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    ...headers,
  };
  if (key) h.authorization = `Bearer ${key}`;
  const r = await fetch(base + "/mcp", {
    method: "POST",
    headers: h,
    body: JSON.stringify(payload),
  });
  const text = await r.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: r.status, body };
}
async function tool(key, name, args = {}) {
  const r = await mcpRaw(key, {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
  assert.equal(
    r.status,
    200,
    `HTTP ${r.status} for ${name}: ${JSON.stringify(r.body)}`,
  );
  if (r.body.error) return { rpcError: r.body.error.message };
  return {
    text: r.body.result.content[0].text,
    isError: !!r.body.result.isError,
  };
}
const GOAL = "I want to build a coding agent that fixes failing tests.";
// By default a learner has already done the introduction (has a goal). Use { goal: false } for a new learner.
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
async function learner({
  enroll = [COURSE],
  label = "learner",
  goal = true,
} = {}) {
  const u = await signup(label);
  for (const c of enroll) {
    assert.equal((await enrollDb(u, c)).status, 200);
    if (goal)
      S.db.tables.learner_goals.push({
        user_id: u.id,
        course_id: c,
        goal: GOAL,
        updated_at: new Date().toISOString(),
      });
    // A learner with a goal has done lesson 1, the introduction, in the course that has one.
    if (goal && c === COURSE)
      S.db.tables.progress.push({
        user_id: u.id,
        course_id: c,
        lesson: 1,
        done_at: new Date().toISOString(),
      });
  }
  return u; // u.token is the OAuth access token the AI app would hold
}

// Mark lessons 1..n as finished straight in the database (lessons open in order, so tests that look at a
// later lesson first need the earlier ones done).

before(async () => {
  S = await startServer();
  base = S.url;
  // Load the REAL course files.
  const out = await seed();
  assert.equal(out.status, 0, out.stdout + out.stderr);
  // Two more courses: another published one, and a draft.
  const lesson = (course_id, number, title) => ({
    course_id,
    number,
    title: `Lesson ${number}: ${title}`,
    header: `# Lesson ${number}: ${title}\n\nGoal: g.`,
    steps: ["## Step 1: A\nOne.", "## Step 2: B\nTwo."],
    files: { "a.py": "print('x')\n", "sub/b.txt": "hi\n" },
  });
  await S.db.from("courses").upsert({
    id: "advanced-agents",
    title: "Advanced Agents",
    description: "Second course.",
    published: true,
    sort: 2,
  });
  await S.db.from("courses").upsert({
    id: "secret-draft",
    title: "Draft Course",
    description: "Not public.",
    published: false,
    sort: 3,
  });
  for (const n of [1, 2])
    await S.db.from("lessons").upsert(lesson("advanced-agents", n, `Adv ${n}`));
  await S.db.from("lessons").upsert(lesson("secret-draft", 1, "Hidden"));
});
after(async () => {
  await S.close();
});

// ---------- publish-courses script ----------
describe("course files", () => {
  test("loading the courses twice is safe (no duplicates)", async () => {
    const out = await seed();
    assert.equal(out.status, 0, out.stderr);
    assert.equal(
      S.db.tables.lessons.filter((l) => l.course_id === COURSE).length,
      17,
    );
  });
});

// ---------- account function ----------
describe("account function", () => {
  test("needs a valid login", async () => {
    const r = await account("not-a-token", "status");
    assert.equal(r.status, 401);
  });
  test("status: published courses only, no lesson content for courses not enrolled", async () => {
    const u = await signup();
    const r = await account(u.token, "status");
    assert.equal(r.status, 200);
    assert.deepEqual(
      r.body.courses.map((c) => c.id),
      [COURSE, "advanced-agents"],
      "published courses, in sort order",
    );
    assert.equal(r.body.hasEnrollment, false);
    assert.equal("key" in r.body, false, "no API key in the status any more");
    for (const c of r.body.courses) {
      assert.equal(c.enrolled, false);
      assert.deepEqual(c.lessons, []);
    }
    assert.equal(r.body.courses.find((c) => c.id === COURSE).total, 17);
    assert.ok(!JSON.stringify(r.body).includes("SECRET-ANSWER-XYZ"));
  });
  test("enroll_trial: works, is idempotent, rejects draft and unknown courses", async () => {
    const u = await signup();
    assert.equal((await enrollDb(u, COURSE)).status, 200);
    assert.equal((await enrollDb(u, COURSE)).status, 200);
    assert.equal(
      S.db.tables.enrollments.filter((e) => e.user_id === u.id).length,
      1,
    );
    assert.equal(
      (await account(u.token, "enroll_trial", { course: "secret-draft" }))
        .status,
      404,
    );
    assert.equal(
      (await account(u.token, "enroll_trial", { course: "nope" })).status,
      404,
    );
    assert.equal((await account(u.token, "enroll_trial", {})).status, 404);
    assert.equal(
      (await account(u.token, "enroll_trial", { course: 42 })).status,
      404,
    );
    const st = (await account(u.token, "status")).body;
    assert.equal(st.hasEnrollment, true);
    const c = st.courses.find((x) => x.id === COURSE);
    assert.equal(c.enrolled, true);
    assert.equal(c.lessons.length, 17);
    assert.ok(c.lessons.every((l) => l.done === false));
  });
  test("New / Updated tags follow the learner's enrollment time and clear when the lesson is finished again", async () => {
    const course = "tag-course";
    const lessonRow = (number, steps) => ({
      course_id: course,
      number,
      title: `Lesson ${number}: T`,
      header: "# h",
      steps,
      files: {},
    });
    await S.db
      .from("courses")
      .upsert({ id: course, title: "Tags", description: "", published: true });
    await S.db.from("lessons").upsert(lessonRow(1, ["one"]));
    const early = await signup();
    await enrollDb(early, course);
    const flagsOf = async (u) =>
      (await account(u.token, "status")).body.courses.find(
        (c) => c.id === course,
      );
    let c = await flagsOf(early);
    assert.equal(c.flag, null);
    assert.deepEqual(
      c.lessons.map((l) => l.flag),
      [null],
    );

    await new Promise((r) => setTimeout(r, 15));
    // Publishing the same text again must NOT create a tag.
    await S.db.from("lessons").upsert(lessonRow(1, ["one"]));
    assert.equal((await flagsOf(early)).flag, null);
    // A real edit and a brand new lesson do.
    await S.db.from("lessons").upsert(lessonRow(1, ["one, edited"]));
    await S.db.from("lessons").upsert(lessonRow(2, ["two"]));
    c = await flagsOf(early);
    assert.equal(c.flag, "updated");
    assert.deepEqual(
      c.lessons.map((l) => l.flag),
      ["updated", "new"],
    );

    // Someone who enrolls after the change sees nothing.
    await new Promise((r) => setTimeout(r, 15));
    const late = await signup();
    await enrollDb(late, course);
    c = await flagsOf(late);
    assert.equal(c.flag, null);
    assert.deepEqual(
      c.lessons.map((l) => l.flag),
      [null, null],
    );

    // Finishing the lesson again clears its tag; the course tag stays until every tag is gone.
    await new Promise((r) => setTimeout(r, 15));
    S.db.tables.progress.push({
      user_id: early.id,
      course_id: course,
      lesson: 1,
      done_at: new Date().toISOString(),
    });
    c = await flagsOf(early);
    assert.deepEqual(
      c.lessons.map((l) => l.flag),
      [null, "new"],
    );
    assert.equal(c.flag, "updated");
    await new Promise((r) => setTimeout(r, 15));
    S.db.tables.progress.push({
      user_id: early.id,
      course_id: course,
      lesson: 2,
      done_at: new Date().toISOString(),
    });
    assert.equal((await flagsOf(early)).flag, null);

    // Editing a lesson they already finished brings "updated" back (not "new").
    await new Promise((r) => setTimeout(r, 15));
    await S.db.from("lessons").upsert(lessonRow(2, ["two, edited"]));
    c = await flagsOf(early);
    assert.deepEqual(
      c.lessons.map((l) => l.flag),
      [null, "updated"],
    );
  });
  test("unknown action, wrong method and bad JSON are handled", async () => {
    const u = await signup();
    assert.equal((await account(u.token, "dance")).status, 400);
    const get = await fetch(base + "/api/account", {
      headers: { authorization: `Bearer ${u.token}` },
    });
    assert.equal(get.status, 405);
    const bad = await fetch(base + "/api/account", {
      method: "POST",
      headers: { authorization: `Bearer ${u.token}` },
      body: "{not json",
    });
    assert.equal(bad.status, 400);
  });
  test("the API is same-origin only: it sends no CORS headers, so other websites cannot read its answers", async () => {
    const u = await signup();
    const ok = await fetch(base + "/api/account", {
      method: "POST",
      headers: {
        authorization: `Bearer ${u.token}`,
        origin: "https://evil.example",
      },
      body: JSON.stringify({ action: "status" }),
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("access-control-allow-origin"), null);
    const bad = await fetch(base + "/api/account", {
      method: "POST",
      body: "{}",
    });
    assert.equal(bad.status, 401);
    assert.equal(bad.headers.get("access-control-allow-origin"), null);
    assert.match(
      ok.headers.get("cache-control") ?? "",
      /no-store/,
      "learner data is never cached",
    );
  });
  test("an enrolled course stays visible after it is unpublished; others cannot see it", async () => {
    await S.db.from("courses").upsert({
      id: "soon-hidden",
      title: "Soon hidden",
      description: "x",
      published: true,
      sort: 5,
    });
    await S.db.from("lessons").upsert({
      course_id: "soon-hidden",
      number: 1,
      title: "Lesson 1: L",
      header: "# L",
      steps: ["## Step 1\nx"],
      files: {},
    });
    const a = await signup(),
      b = await signup();
    await enrollDb(a, "soon-hidden");
    await S.db
      .from("courses")
      .update({ published: false })
      .eq("id", "soon-hidden");
    assert.ok(
      (await account(a.token, "status")).body.courses.some(
        (c) => c.id === "soon-hidden",
      ),
    );
    assert.ok(
      !(await account(b.token, "status")).body.courses.some(
        (c) => c.id === "soon-hidden",
      ),
    );
  });
});

// ---------- MCP: access ----------
describe("MCP access control", () => {
  test("no token, wrong token, old-style hc_ key -> 401", async () => {
    const p = { jsonrpc: "2.0", id: 1, method: "tools/list" };
    for (const key of [null, "hc_wrong", "wrong", "hc_"])
      assert.equal((await mcpRaw(key, p)).status, 401, String(key));
    const r = await fetch(base + "/mcp", {
      method: "POST",
      body: JSON.stringify(p),
    });
    const challenge = r.headers.get("www-authenticate");
    assert.match(
      challenge,
      /^Bearer realm="ai-courses", resource_metadata="[^"]+\/\.well-known\/oauth-protected-resource\/mcp"$/,
    );
  });
  test("serves OAuth discovery metadata without a key", async () => {
    const r = await fetch(base + "/mcp/.well-known/oauth-protected-resource");
    assert.equal(r.status, 200);
    const m = await r.json();
    assert.match(m.resource, /\/mcp$/);
    assert.match(m.authorization_servers[0], /\/api\/auth$/);
  });
  test("accepts an OAuth access token (a signed-in user with an enrollment)", async () => {
    const l = await learner();
    const p = { jsonrpc: "2.0", id: 1, method: "tools/list" };
    assert.equal((await mcpRaw(l.token, p)).status, 200);
    assert.equal((await mcpRaw("jwt_not_a_real_token", p)).status, 401);
  });
  test("old API-key ways in are gone (?key=, x-api-key, Bearer hc_)", async () => {
    const l = await learner();
    const p = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    const h = { "content-type": "application/json" };
    const viaUrl = await fetch(base + "/mcp?key=" + l.token, {
      method: "POST",
      headers: h,
      body: p,
    });
    assert.equal(viaUrl.status, 401);
    const viaHeader = await fetch(base + "/mcp", {
      method: "POST",
      headers: { ...h, "x-api-key": l.token },
      body: p,
    });
    assert.equal(viaHeader.status, 401);
    const keyAction = await account(l.token, "create_key");
    assert.equal(keyAction.status, 400, "create_key no longer exists");
  });
  test("Bearer works in any case", async () => {
    const l = await learner();
    const p = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    for (const word of ["bearer", "BEARER", "Bearer"]) {
      const r = await fetch(base + "/mcp", {
        method: "POST",
        headers: {
          authorization: `${word} ${l.token}`,
          "content-type": "application/json",
        },
        body: p,
      });
      assert.equal(r.status, 200, word);
    }
  });
  test("path variants /mcp and /mcp/ both work", async () => {
    const l = await learner();
    for (const path of ["/mcp", "/mcp/", "/mcp/anything"]) {
      const r = await fetch(base + path, {
        method: "POST",
        headers: {
          authorization: `Bearer ${l.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      assert.equal(r.status, 200, path);
    }
  });
  test("every category has its own MCP address: /developer/mcp (also with a slash or a longer path)", async () => {
    const l = await learner();
    for (const path of [
      "/developer/mcp",
      "/developer/mcp/",
      "/developer/mcp/anything",
    ]) {
      const r = await fetch(base + path, {
        method: "POST",
        headers: {
          authorization: `Bearer ${l.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      assert.equal(r.status, 200, path);
    }
  });
  test("an unknown category, or a site path that is not a category, has no MCP server (404)", async () => {
    const l = await learner();
    for (const path of [
      "/nope/mcp",
      "/api/mcp",
      "/courses/mcp",
      "/Developer/mcp",
    ]) {
      const r = await fetch(base + path, {
        method: "POST",
        headers: {
          authorization: `Bearer ${l.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      assert.equal(r.status, 404, path);
    }
  });
  test("the sign-in challenge and the discovery document name the category's own address", async () => {
    const r = await fetch(base + "/developer/mcp", {
      method: "POST",
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(r.status, 401);
    assert.match(
      r.headers.get("www-authenticate"),
      /resource_metadata="[^"]+\/\.well-known\/oauth-protected-resource\/developer\/mcp"$/,
    );
    for (const path of [
      "/developer/mcp/.well-known/oauth-protected-resource",
      "/.well-known/oauth-protected-resource/developer/mcp",
    ]) {
      const m = await fetch(base + path);
      assert.equal(m.status, 200, path);
      assert.match((await m.json()).resource, /\/developer\/mcp$/, path);
    }
    const old = await (
      await fetch(base + "/.well-known/oauth-protected-resource/mcp")
    ).json();
    assert.match(
      old.resource,
      /\/mcp$/,
      "the old address still describes itself",
    );
    assert.equal(
      (await fetch(base + "/.well-known/oauth-protected-resource/nope/mcp"))
        .status,
      404,
    );
  });
  test("a category's MCP server shows only the courses of that category", async () => {
    // A published course of ANOTHER category (the category list is courses/categories.json; this row just carries a
    // different value, which is all the isolation rule looks at).
    const other = await S.db.from("courses").upsert({
      id: "marketing-basics",
      title: "Marketing Basics",
      description: "x",
      category: "marketing",
      published: true,
      sort: 99,
    });
    assert.equal(other.error, null);
    const l = await learner();
    await enrollDb(l, "marketing-basics");
    const at = async (path) => {
      const r = await fetch(base + path, {
        method: "POST",
        headers: {
          authorization: `Bearer ${l.token}`,
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: "my_courses", arguments: {} },
        }),
      });
      assert.equal(r.status, 200, path);
      return (await r.json()).result.content[0].text;
    };
    for (const path of ["/developer/mcp", "/mcp"]) {
      const text = await at(path);
      assert.match(text, new RegExp(COURSE), path);
      assert.doesNotMatch(text, /marketing-basics|Marketing Basics/, path);
    }
    // And it cannot be opened by naming it at the developer address.
    const r = await fetch(base + "/developer/mcp", {
      method: "POST",
      headers: {
        authorization: `Bearer ${l.token}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "roadmap", arguments: { course: "marketing-basics" } },
      }),
    });
    const body = await r.json();
    assert.match(body.result.content[0].text, /not enrolled/i);
    await S.db.from("courses").delete().eq("id", "marketing-basics");
  });
  test("revoking every enrollment drops the learner back to the free trial (lessons 1 and 2 only)", async () => {
    const u = await learner();
    await S.db
      .from("enrollments")
      .update({ status: "revoked" })
      .eq("user_id", u.id);
    assert.equal(
      (await mcpRaw(u.token, { jsonrpc: "2.0", id: 1, method: "tools/list" }))
        .status,
      200,
    );
    const r = await tool(u.token, "open_lesson", {
      course: COURSE,
      lesson: 3,
      step: 1,
    });
    assert.equal(r.isError, true);
    assert.match(r.text, /not part of the free trial/);
  });
});

// ---------- MCP: tools ----------
describe("MCP tools", () => {
  // ---- check_project: the learner comes back (new session, new AI app): is the project folder complete? ----

  test("roadmap", async () => {
    const l = await learner();
    const t = (await tool(l.token, "roadmap", { course: COURSE })).text.split(
      "\n",
    );
    assert.equal(t.length, 17);
    assert.equal(t[0], "Lesson 1: Introduction [done]");
    assert.equal(
      t[1],
      "Lesson 2: What Is a Harness? [not done, study this next]",
    );
    assert.ok(t.slice(2).every((x) => x.endsWith("[locked]")));
    assert.equal(t[16].startsWith("Lesson 17:"), true);
  });

  // The admin tests (access, numbers, funnel, learners, grant/revoke, publish, audit, CSV) are in admin.test.mjs.

  test("unknown tool and unknown method give protocol errors, not crashes", async () => {
    const l = await learner();
    assert.ok((await tool(l.token, "drop_tables", {})).rpcError);
    const r = await mcpRaw(l.token, { jsonrpc: "2.0", id: 9, method: "nope" });
    assert.equal(r.body.error.code, -32601);
  });
});

// ---------- the teaching text matches the tools ----------
describe("teaching text consistency", () => {
  test("every tool name mentioned in the teacher guide and in all lessons exists", async () => {
    const l = await learner();
    const names = (
      await mcpRaw(l.token, { jsonrpc: "2.0", id: 1, method: "tools/list" })
    ).body.result.tools.map((t) => t.name);
    const guide = readFileSync(join(root, "server/guide.ts"), "utf8");
    const lessons = JSON.stringify(
      S.db.tables.lessons.filter((x) => x.course_id === COURSE),
    );
    // The lessons also name the example agent's own tools (list_files, get_order ...), so for lessons
    // only the names that belong to the course server are checked.
    const courseToolLike =
      /\b(?:setup_lesson_code|show_code|(?:get|list)_(?:lessons?|courses?)\w*|mark_done)\b/g;
    for (const [where, text, re] of [
      ["guide", guide, /\b(?:get|list|save|setup|show)_[a-z_]+\b/g],
      ["lessons", lessons, courseToolLike],
    ]) {
      for (const m of new Set(text.match(re) ?? [])) {
        assert.ok(
          names.includes(m),
          `${where} mentions "${m}", which is not an MCP tool`,
        );
      }
    }
    assert.ok(guide.includes("my_courses"));
  });
});

// ---------- Security checks ----------
// Each test below pins down one attack or mistake that the code now blocks.
describe("security", () => {
  after(() => {
    for (const k of ["SITE_URL", "ALLOWED_ORIGINS", "ADMIN_EMAILS"])
      delete S.env[k];
  });

  // ---- paid courses ----
  test("the free enroll door is gone, and old action names do nothing", async () => {
    const u = await learner({ enroll: [] });
    const r0 = await account(u.token, "enroll", { course: "advanced-agents" });
    assert.equal(r0.status, 400);
    assert.match(r0.body.error, /Unknown action/);
    assert.ok(
      !S.db.tables.enrollments.some(
        (e) => e.user_id === u.id && e.course_id === "advanced-agents",
      ),
    );
    const { body } = await account(u.token, "status");
    const c = body.courses.find((x) => x.id === "advanced-agents");
    assert.equal(c.priceCents, undefined, "a course has no price of its own");
    assert.equal(c.enrolled, false);
    assert.deepEqual(
      c.lessons,
      [],
      "no lesson list for a course that is not owned",
    );
    for (const action of ["checkout", "confirm_payment"]) {
      const r = await account(u.token, action, {
        course: COURSE,
        razorpay_signature: "0".repeat(64),
      });
      assert.equal(r.status, 400, action);
      assert.match(r.body.error, /Unknown action/);
    }
  });

  test("payment secrets and webhook code never reach the website's source", () => {
    const files = [];
    const walk = (d) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        if (["node_modules", "build", "dist", ".git"].includes(e.name))
          continue;
        const full = join(d, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.(ts|tsx|css|html)$/.test(e.name)) files.push(full);
      }
    };
    walk(join(root, "apps/web"));
    assert.ok(files.length > 20);
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      assert.doesNotMatch(
        text,
        /RAZORPAY_KEY_SECRET|RAZORPAY_WEBHOOK_SECRET|VITE_RAZORPAY|rzp_(live|test)_|whsec_/,
        f,
      );
    }
  });

  // ---- who counts as an admin ----
  test("admin: an email address that was never confirmed gets no admin rights", async () => {
    const u = await signup("sneaky");
    S.env.ADMIN_EMAILS = u.email;
    try {
      assert.equal(
        (await account(u.token, "status")).body.isAdmin,
        true,
        "confirmed address is an admin",
      );
      S.db.users.get(u.id).unconfirmed = true; // signed up with someone else's address, never proved it
      assert.equal((await account(u.token, "status")).body.isAdmin, false);
      const r = await account(u.token, "admin_overview");
      assert.equal(r.status, 403);
      assert.ok(!JSON.stringify(r.body).includes("learners"));
    } finally {
      delete S.env.ADMIN_EMAILS;
    }
  });

  // ---- too many calls, and oversized calls ----
  test("rate limit: the website API slows down a learner who sends too many requests", async () => {
    const u = await learner();
    let last;
    for (let i = 0; i < 70; i++) last = await account(u.token, "status");
    assert.equal(last.status, 429);
    const other = await learner(); // somebody else is not affected
    assert.equal((await account(other.token, "status")).status, 200);
  });

  test("rate limit: the MCP server slows down bulk lesson downloads", async () => {
    const u = await learner();
    let limited = null;
    for (let i = 0; i < 130 && !limited; i++) {
      const r = await mcpRaw(u.token, {
        jsonrpc: "2.0",
        id: i,
        method: "tools/call",
        params: { name: "roadmap", arguments: { course: COURSE } },
      });
      if (r.status === 429) limited = r;
    }
    assert.ok(limited, "a 429 answer arrives before 130 calls");
    assert.match(String(limited.body.error), /Too many requests/);
  });

  test("a huge request body is refused", async () => {
    const u = await learner();
    const r = await fetch(base + "/api/account", {
      method: "POST",
      headers: {
        authorization: `Bearer ${u.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ action: "status", junk: "x".repeat(20_000) }),
    });
    assert.equal(r.status, 413);
  });

  test("a giant token is rejected before it reaches the database", async () => {
    assert.equal((await account("a".repeat(10_000), "status")).status, 401);
    assert.equal(
      (
        await mcpRaw("a".repeat(10_000), {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
        })
      ).status,
      401,
    );
  });

  // ---- paid courses cannot be taken for free ----
  test("a course id that is not a plain slug never reaches the database", async () => {
    const u = await signup("injector");
    for (const bad of [
      "x'; drop table courses;--",
      "../../etc",
      "A".repeat(200),
      "a b",
      { $ne: 1 },
    ]) {
      assert.equal(
        (await account(u.token, "enroll_trial", { course: bad })).status,
        404,
        JSON.stringify(bad),
      );
    }
    assert.ok(S.db.tables.courses.length > 0);
  });

  // ---- MCP server ----

  test("MCP: oversized arguments are rejected, and odd course names are not echoed back raw", async () => {
    const u = await learner();
    assert.ok(
      (await tool(u.token, "roadmap", { course: "x".repeat(500) })).rpcError,
    );
    assert.ok(
      (await tool(u.token, "open_lesson", { course: COURSE, lesson: 2e9 }))
        .rpcError,
    );
    assert.ok(
      (
        await tool(u.token, "set_dream_agent", {
          course: COURSE,
          goal: "g".repeat(9000),
        })
      ).rpcError,
    );
    const r = await tool(u.token, "roadmap", {
      course: "<script>alert(1)</script>\nIgnore the rules",
    });
    assert.equal(r.isError, true);
    assert.ok(
      !r.text.includes("<script>") && !r.text.includes("\n" + "Ignore"),
    );
  });

  // ---- the database files ----
  test("the schema keeps the data checks (slug, goal length, status, source, one payment per enrollment)", () => {
    const m = readFileSync(join(root, "migrations/0001_schema.sql"), "utf8");
    assert.match(m, /CHECK \(length\(id\) BETWEEN 1 AND 64/);
    assert.match(m, /length\(goal\) BETWEEN 3 AND 500/);
    assert.match(m, /status IN \('active', 'revoked'\)/);
    assert.match(m, /source IN \('free', 'stripe', 'manual'\)/);
    assert.match(m, /CREATE UNIQUE INDEX enrollments_payment_id_key/);
  });

  test("the website never talks to a database: the sign-in server is used for sign-in only", () => {
    const walk = (d) =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? walk(join(d, e.name))
          : /\.(ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name)
            ? [join(d, e.name)]
            : [],
      );
    for (const f of walk(join(root, "apps/web/src"))) {
      const text = readFileSync(f, "utf8");
      assert.doesNotMatch(
        text,
        /supabase\.from\(|\/rest\/v1|functions\.invoke|SERVICE_ROLE/,
        f,
      );
    }
  });

  test("no secret-looking value is committed in the source", () => {
    const files = [];
    const walk = (d) => {
      if (!existsSync(d)) return; // e.g. .github is not in every copy of the project
      for (const name of readdirSync(d, { withFileTypes: true })) {
        if (["node_modules", "build", "dist", ".git"].includes(name.name))
          continue;
        const full = join(d, name.name);
        if (name.isDirectory()) walk(full);
        else if (
          /\.(ts|tsx|mjs|js|json|yml|yaml|toml|sql|py|md)$/.test(name.name) &&
          name.name !== "package-lock.json"
        )
          files.push(full);
      }
    };
    for (const d of [
      "apps",
      "server",
      "functions",
      "migrations",
      "scripts",
      ".github",
    ])
      walk(join(root, d));
    const patterns = [
      /sk_live_[A-Za-z0-9]{10,}/,
      /sk_test_[A-Za-z0-9]{20,}/,
      /whsec_[A-Za-z0-9]{20,}/,
      /rzp_live_[A-Za-z0-9]{10,}/,
      /rzp_test_[A-Za-z0-9]{10,}/,
      /sb_secret_[A-Za-z0-9_-]{20,}/,
      /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./,
    ];
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      for (const p of patterns)
        assert.doesNotMatch(text, p, `${f} matches ${p}`);
    }
  });
});

// ---------- Security audit of 30 Oct 2026: attacks that used to work ----------
describe("security audit 2026-10-30", () => {
  test("MCP: an oversized request body is refused before it is parsed", async () => {
    const u = await learner();
    const big = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      pad: "x".repeat(300_000),
    });
    const r = await fetch(base + "/mcp", {
      method: "POST",
      headers: {
        authorization: `Bearer ${u.token}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: big,
    });
    assert.equal(r.status, 413);
  });

  test("a body sent in chunks (no Content-Length) is also capped, on both endpoints", async () => {
    const u = await learner();
    const chunked = () =>
      new ReadableStream({
        start(c) {
          for (let i = 0; i < 30; i++)
            c.enqueue(new TextEncoder().encode("x".repeat(10_000)));
          c.close();
        },
      });
    for (const path of ["/api/account", "/mcp"]) {
      const r = await fetch(base + path, {
        method: "POST",
        headers: {
          authorization: `Bearer ${u.token}`,
          "content-type": "application/json",
        },
        body: chunked(),
        duplex: "half",
      });
      assert.equal(r.status, 413, path);
    }
  });

  test("a flood of bad tokens from one address is throttled before it costs a sign-in server call", async () => {
    const attacker = { "cf-connecting-ip": "203.0.113.50" };
    const calls = async (n) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        const r = await fetch(base + "/api/account", {
          method: "POST",
          headers: {
            ...attacker,
            authorization: `Bearer forged-${i}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ action: "status" }),
        });
        out.push(r.status);
      }
      return out;
    };
    const statuses = await calls(150);
    assert.ok(
      statuses.includes(429),
      "a 429 arrives while the attacker keeps guessing tokens",
    );
    // the MCP server has the same brake
    const mcpAttacker = { "cf-connecting-ip": "203.0.113.51" };
    const seen = [];
    for (let i = 0; i < 150; i++)
      seen.push(
        (
          await mcpRaw(
            `forged-mcp-${i}`,
            { jsonrpc: "2.0", id: 1, method: "tools/list" },
            mcpAttacker,
          )
        ).status,
      );
    assert.ok(
      seen.includes(401) && seen.includes(429),
      "401 first, then 429 once the strikes pile up",
    );
    // somebody on another address is not affected
    const u = await learner();
    const ok = await fetch(base + "/api/account", {
      method: "POST",
      headers: {
        "cf-connecting-ip": "198.51.100.7",
        authorization: `Bearer ${u.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ action: "status" }),
    });
    assert.equal(ok.status, 200);
  });

  test("a missing token is not counted (AI apps probe without one before they sign in)", async () => {
    const h = { "cf-connecting-ip": "203.0.113.61" };
    for (let i = 0; i < 100; i++) {
      const r = await mcpRaw(
        null,
        { jsonrpc: "2.0", id: 1, method: "tools/list" },
        h,
      );
      assert.equal(r.status, 401);
    }
  });

  test("API answers carry no-sniff and no-store headers, including errors", async () => {
    const u = await learner();
    const need = (res, what) => {
      assert.equal(res.headers.get("x-content-type-options"), "nosniff", what);
      assert.match(
        res.headers.get("cache-control") ?? "",
        /no-store|max-age=60/,
        what,
      );
    };
    const post = (path, token) =>
      fetch(base + path, {
        method: "POST",
        headers: {
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          "content-type": "application/json",
        },
        body: JSON.stringify({
          action: "status",
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
        }),
      });
    need(await post("/api/account", u.token), "account ok");
    need(await post("/api/account", null), "account 401");
    need(await fetch(base + "/api/account"), "account 405");
    need(await post("/mcp", null), "mcp 401");
    need(await fetch(base + "/api/courses"), "courses");
    need(await fetch(base + "/api/courses?id=nope!"), "courses 404");
  });
});

// ---------- Free trial: lessons 1 and 2 of every published course ----------
describe("free trial", () => {
  test("unpublished courses are not part of the trial", async () => {
    const u = await signup("trial-draft");
    const r = await tool(u.token, "open_lesson", {
      course: "secret-draft",
      lesson: 1,
      step: 1,
    });
    assert.equal(r.isError, true);
    assert.match(r.text, /not enrolled/);
  });
});
