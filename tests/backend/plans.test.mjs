// Plan tests: admin CRUD, validation, and access through a plan. Real server code + real SQLite.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { setEnv } from "../../server/env.ts";
import {
  adminSavePlan,
  adminSetPlanPublished,
  adminDeletePlan,
  adminPlans,
} from "../../server/admin.ts";
import { listPublishedPlans, planAccessFor } from "../../server/plans.ts";
import { addMember, removeMember } from "../../server/team.ts";
import { loadAccess, lessonAccess } from "../../server/access.ts";

const ADMIN = { email: "admin@example.com" };
const U = "11111111-1111-4111-8111-111111111111";
let d1;

beforeEach(() => {
  d1 = createD1();
  for (const f of readdirSync(new URL("../../migrations/", import.meta.url))
    .filter((n) => n.endsWith(".sql"))
    .sort())
    d1.sqlite.exec(
      readFileSync(new URL(`../../migrations/${f}`, import.meta.url), "utf8"),
    );
  d1.sqlite.exec(`
    INSERT INTO users (id, email) VALUES ('${U}', 'u@example.com');
    INSERT INTO courses (id, title, published) VALUES ('c-a','A',1),('c-b','B',1),('c-c','C',1);`);
  setEnv({ DB: d1 });
});

const draft = (o = {}) => ({
  name: "Pro",
  features: ["All lessons", ""],
  courseIds: ["c-a", "c-b"],
  priceCents: 49900,
  currency: "inr",
  durationMonths: 3,
  ...o,
});
const rej = (p, re) => assert.rejects(p, (e) => re.test(e.message));

test("create: slug from the name, unique, blank features dropped, off sale by default", async () => {
  const a = await adminSavePlan(draft(), ADMIN);
  const b = await adminSavePlan(draft(), ADMIN);
  assert.equal(a.id, "pro");
  assert.equal(b.id, "pro-2");
  const { plans } = await adminPlans();
  const p = plans.find((x) => x.id === "pro");
  assert.deepEqual(p.features, ["All lessons"]);
  assert.equal(p.published, false);
  assert.equal((await listPublishedPlans()).length, 0);
});

test("validation", async () => {
  await rej(adminSavePlan(draft({ name: "  " }), ADMIN), /./);
  await rej(adminSavePlan(draft({ name: "<b>x</b>" }), ADMIN), /./);
  await rej(
    adminSavePlan(draft({ courseIds: [] }), ADMIN),
    /at least one course/,
  );
  await rej(adminSavePlan(draft({ courseIds: ["nope"] }), ADMIN), /not found/);
  await rej(adminSavePlan(draft({ priceCents: 5 }), ADMIN), /price/i);
  await rej(adminSavePlan(draft({ priceCents: 1.5 }), ADMIN), /price/i);
  await rej(adminSavePlan(draft({ currency: "xyz" }), ADMIN), /currency/i);
  await rej(
    adminSavePlan(draft({ durationMonths: 2 }), ADMIN),
    /1, 3, 6 or 12/,
  );
  await rej(
    adminSavePlan(draft({ features: Array(13).fill("x") }), ADMIN),
    /features/,
  );
});

test("publish needs a course, listed plans carry their courses; unpublish hides it", async () => {
  const { id } = await adminSavePlan(draft(), ADMIN);
  await adminSetPlanPublished({ plan: id, published: true }, ADMIN);
  const [p] = await listPublishedPlans();
  assert.equal(p.id, id);
  assert.deepEqual(p.courses.map((c) => c.id).sort(), ["c-a", "c-b"]);
  await adminSetPlanPublished({ plan: id, published: false }, ADMIN);
  assert.equal((await listPublishedPlans()).length, 0);
});

test("edit: courses added/removed, big price change needs confirm", async () => {
  const { id } = await adminSavePlan(draft(), ADMIN);
  await adminSavePlan({ ...draft({ courseIds: ["c-b", "c-c"] }), id }, ADMIN);
  const links = d1.sqlite
    .prepare("SELECT course_id FROM plan_courses WHERE plan_id=? ORDER BY 1")
    .all(id)
    .map((r) => r.course_id);
  assert.deepEqual(links, ["c-b", "c-c"]);
  await rej(
    adminSavePlan({ ...draft({ priceCents: 4000000 }), id }, ADMIN),
    /confirm/,
  );
  await adminSavePlan(
    { ...draft({ priceCents: 4000000 }), id, confirm: true },
    ADMIN,
  );
  assert.equal(
    d1.sqlite.prepare("SELECT price_cents FROM plans WHERE id=?").get(id)
      .price_cents,
    4000000,
  );
});

test("delete works with no subscribers and is refused with one", async () => {
  const a = await adminSavePlan(draft(), ADMIN);
  const b = await adminSavePlan(draft({ name: "Other" }), ADMIN);
  d1.sqlite
    .prepare(
      "INSERT INTO subscriptions (user_id, plan_id, status, source, expires_at) VALUES (?,?, 'active','manual',?)",
    )
    .run(U, b.id, "2099-01-01T00:00:00.000Z");
  await rej(adminDeletePlan({ plan: b.id }, ADMIN), /./);
  await adminDeletePlan({ plan: a.id }, ADMIN);
  assert.equal(
    d1.sqlite
      .prepare("SELECT COUNT(*) n FROM plan_courses WHERE plan_id=?")
      .get(a.id).n,
    0,
  );
});

test("access through a plan: active covers its courses, expired and revoked do not", async () => {
  const { id } = await adminSavePlan(draft(), ADMIN);
  const ins = (status, exp) =>
    d1.sqlite
      .prepare(
        "INSERT OR REPLACE INTO subscriptions (user_id, plan_id, status, source, expires_at) VALUES (?,?,?,'razorpay',?)",
      )
      .run(U, id, status, exp);
  ins("active", "2099-01-01T00:00:00.000Z");
  assert.deepEqual([...(await planAccessFor(U)).courses.keys()].sort(), [
    "c-a",
    "c-b",
  ]);
  ins("active", "2000-01-01T00:00:00.000Z");
  assert.equal((await planAccessFor(U)).courses.size, 0);
  ins("revoked", "2099-01-01T00:00:00.000Z");
  assert.equal((await planAccessFor(U)).courses.size, 0);
});

test("a plan never opens a course that is not published (and opens it the day it is published)", async () => {
  // The plan lists a published course and two drafts, like a plan made before every course is live.
  d1.sqlite.exec("UPDATE courses SET published = 0 WHERE id IN ('c-b','c-c')");
  const { id } = await adminSavePlan(
    draft({ courseIds: ["c-a", "c-b", "c-c"] }),
    ADMIN,
  );
  d1.sqlite
    .prepare(
      "INSERT INTO subscriptions (user_id, plan_id, status, source, expires_at) VALUES (?,?,'active','razorpay','2099-01-01T00:00:00.000Z')",
    )
    .run(U, id);
  assert.deepEqual([...(await planAccessFor(U)).courses.keys()], ["c-a"]);

  // The shared check used by the AI teacher (MCP) and the visual lesson API.
  const user = { id: U, email: "u@example.com" };
  const access = await loadAccess(user);
  assert.deepEqual(access.enrolled, ["c-a"]);
  assert.equal(lessonAccess(access, "c-a", 9), "open");
  assert.equal(lessonAccess(access, "c-b", 1), "no_course"); // looks like it does not exist
  assert.equal(lessonAccess(access, "c-c", 9), "no_course");

  // Publishing opens it at once for the subscriber, nothing else to do.
  d1.sqlite.exec("UPDATE courses SET published = 1 WHERE id = 'c-b'");
  assert.deepEqual([...(await planAccessFor(U)).courses.keys()].sort(), [
    "c-a",
    "c-b",
  ]);
  // Unpublishing closes it again.
  d1.sqlite.exec("UPDATE courses SET published = 0 WHERE id = 'c-a'");
  assert.deepEqual([...(await planAccessFor(U)).courses.keys()], ["c-b"]);
});

// ---- team seats ------------------------------------------------------------------------------------------
test("team seats: members get the courses, the limit holds, access follows the buyer", async () => {
  const M = "22222222-2222-4222-8222-222222222222";
  const N = "33333333-3333-4333-8333-333333333333";
  d1.sqlite.exec(`
    UPDATE users SET email_verified = 1;
    INSERT INTO users (id, email, email_verified) VALUES ('${M}','m@example.com',1), ('${N}','n@example.com',1);`);
  const { id } = await adminSavePlan(draft({ seats: 2 }), ADMIN);
  d1.sqlite.exec(
    `INSERT INTO subscriptions (user_id, plan_id, expires_at) VALUES ('${U}','${id}','2999-01-01T00:00:00.000Z')`,
  );
  const owner = { id: U, email: "u@example.com" };
  const has = async (user) => (await planAccessFor(user)).courses.size;

  await rej(
    addMember(
      { id: M, email: "m@example.com" },
      { plan: id, email: "n@example.com" },
    ),
    /active subscription/,
  );
  await addMember(owner, { plan: id, email: " M@Example.com " });
  await addMember(owner, { plan: id, email: "m@example.com" }); // adding twice is harmless
  await rej(
    addMember(owner, { plan: id, email: "n@example.com" }),
    /All seats/,
  );
  assert.equal(await has(M), 2);
  assert.equal(await has(N), 0);

  // Fewer seats than members: the extra person is shut out.
  await adminSavePlan(draft({ id, seats: 1 }), ADMIN);
  assert.equal(await has(M), 0);
  await adminSavePlan(draft({ id, seats: 2 }), ADMIN);

  d1.sqlite.exec("UPDATE subscriptions SET status = 'revoked'");
  assert.equal(await has(M), 0);
  d1.sqlite.exec("UPDATE subscriptions SET status = 'active'");
  await removeMember(owner, { plan: id, email: "m@example.com" });
  assert.equal(await has(M), 0);
});

test("team seats: only two removals in 30 days", async () => {
  const { id } = await adminSavePlan(draft({ seats: 5 }), ADMIN);
  d1.sqlite.exec(`
    INSERT INTO users (id, email) VALUES ('m1','a@x.com'), ('m2','b@x.com'), ('m3','c@x.com');
    INSERT INTO subscriptions (user_id, plan_id, expires_at) VALUES ('${U}','${id}','2999-01-01T00:00:00.000Z')`);
  const owner = { id: U, email: "u@example.com" };
  const add = (email) => addMember(owner, { plan: id, email });
  const remove = (email) => removeMember(owner, { plan: id, email });
  for (const e of ["a@x.com", "b@x.com", "c@x.com", "typo@x.com"]) await add(e);
  await remove("a@x.com");
  await remove("a@x.com"); // already gone: does not use up a change
  await remove("b@x.com");
  await rej(remove("c@x.com"), /try again later/);
  await rej(remove("typo@x.com"), /try again later/);
  d1.sqlite.exec(
    "UPDATE plan_member_removals SET removed_at = '2000-01-01T00:00:00.000Z'",
  );
  await remove("c@x.com");
});
