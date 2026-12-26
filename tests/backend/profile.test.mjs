// The Account page's server side: profile facts, the AI apps a learner allowed, and taking that permission back.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { setEnv } from "../../server/env.ts";
import {
  deleteAccount,
  listApps,
  myProfile,
  revokeApp,
} from "../../server/profile.ts";

const ME = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
let d1;
const rej = (p, re) => assert.rejects(p, (e) => re.test(e.message));
const count = (table, who) =>
  d1.sqlite
    .prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE userId = ?`)
    .get(who).n;

beforeEach(() => {
  d1 = createD1();
  for (const f of readdirSync(new URL("../../migrations/", import.meta.url))
    .filter((n) => n.endsWith(".sql"))
    .sort())
    d1.sqlite.exec(
      readFileSync(new URL(`../../migrations/${f}`, import.meta.url), "utf8"),
    );
  d1.sqlite.exec(`
    INSERT INTO users (id, email, name, email_verified, created_at, last_sign_in_at) VALUES
      ('${ME}','me@example.com','Me',1,'2026-10-01T10:00:00.000Z','2026-12-15T08:00:00.000Z'),
      ('${OTHER}','other@example.com','Other',1,'2026-10-02T10:00:00.000Z',NULL);
    INSERT INTO "account" (id, accountId, providerId, userId, createdAt, updatedAt) VALUES
      ('a1','g1','google','${ME}','2026-10-01','2026-10-01');
    INSERT INTO "oauthClient" (id, clientId, name, redirectUris) VALUES
      ('k1','client-claude','Claude Code','[]'),
      ('k2','client-cursor','Cursor' || char(10) || '<b>x</b>','[]');
    INSERT INTO "oauthConsent" (id, clientId, userId, scopes, createdAt, updatedAt) VALUES
      ('c1','client-claude','${ME}','openid profile email','2026-12-01T00:00:00.000Z','2026-12-01T00:00:00.000Z'),
      ('c2','client-claude','${ME}','openid','2026-11-01T00:00:00.000Z','2026-11-01T00:00:00.000Z'),
      ('c3','client-cursor','${ME}','openid','2026-12-10T00:00:00.000Z','2026-12-10T00:00:00.000Z'),
      ('c4','client-claude','${OTHER}','openid','2026-12-02T00:00:00.000Z','2026-12-02T00:00:00.000Z');
    INSERT INTO "oauthRefreshToken" (id, token, clientId, userId, expiresAt, createdAt, scopes) VALUES
      ('r1','tok1','client-claude','${ME}','2027-01-01','2026-12-01','openid'),
      ('r2','tok2','client-claude','${OTHER}','2027-01-01','2026-12-02','openid');
    INSERT INTO "oauthAccessToken" (id, token, clientId, userId, expiresAt, createdAt, scopes) VALUES
      ('t1','at1','client-claude','${ME}','2026-12-15','2026-12-15','openid'),
      ('t2','at2','client-claude','${OTHER}','2026-12-15','2026-12-15','openid');`);
  setEnv({ DB: d1, BETTER_AUTH_SECRET: "test-secret" });
});

test("profile: join date, last sign-in and how the person signs in", async () => {
  const p = await myProfile(ME);
  assert.equal(p.createdAt, "2026-10-01T10:00:00.000Z");
  assert.equal(p.lastSignInAt, "2026-12-15T08:00:00.000Z");
  assert.deepEqual(p.providers, ["google"]);
  const o = await myProfile(OTHER);
  assert.equal(o.lastSignInAt, null);
  assert.deepEqual(o.providers, []);
});

test("apps: only my own, one line per app, newest first, names as plain text", async () => {
  const { apps } = await listApps(ME);
  assert.deepEqual(
    apps.map((a) => a.clientId),
    ["client-cursor", "client-claude"],
  );
  assert.equal(apps[1].name, "Claude Code");
  assert.equal(apps[1].connectedAt, "2026-12-01T00:00:00.000Z");
  assert.deepEqual(apps[1].scopes, ["openid", "profile", "email"]);
  assert.equal(apps[0].name, "Cursor <b>x</b>"); // no line break; React shows it as text, never as markup
  assert.equal((await listApps(OTHER)).apps.length, 1);
});

test("revoke: removes my consent and tokens for that app, nobody else's", async () => {
  await revokeApp(ME, { clientId: "client-claude" });
  assert.deepEqual(
    (await listApps(ME)).apps.map((a) => a.clientId),
    ["client-cursor"],
  );
  assert.equal(count("oauthRefreshToken", ME), 0);
  assert.equal(count("oauthAccessToken", ME), 0);
  // The other learner's grant to the same app is untouched.
  assert.equal(count("oauthConsent", OTHER), 1);
  assert.equal(count("oauthRefreshToken", OTHER), 1);
  assert.equal(count("oauthAccessToken", OTHER), 1);
});

test("revoke: an app I never allowed, or a bad id, is refused", async () => {
  await rej(revokeApp(ME, { clientId: "nope" }), /not found/);
  await rej(revokeApp(ME, {}), /not found/);
  await rej(revokeApp(ME, { clientId: "x".repeat(300) }), /not found/);
  // Someone else's grant cannot be revoked by guessing its id when I have none for it.
  await rej(revokeApp(OTHER, { clientId: "client-cursor" }), /not found/);
  assert.equal((await listApps(ME)).apps.length, 2);
});

// ---- Delete account -------------------------------------------------------------------------------------------------

const BUDDY = "33333333-3333-4333-8333-333333333333"; // owns a team plan that lists ME as a member
const MEETING_MINE = "a".repeat(20); // made by ME on ME's own team
const MEETING_BUDDY = "b".repeat(20); // made by BUDDY; ME is only invited
const ME_USER = { id: ME, email: "me@example.com" };

// Gives ME a little of everything, plus a neighbour (OTHER, BUDDY) whose data must survive.
function seedLearner() {
  d1.sqlite.exec(`
    INSERT INTO users (id, email, name, email_verified) VALUES ('${BUDDY}','buddy@example.com','Buddy',1);
    INSERT INTO courses (id, title, published) VALUES ('c-a','Course A',1);
    INSERT INTO lessons (course_id, number, title, header, steps, files) VALUES ('c-a',1,'L1','h','[]','{}');
    INSERT INTO plans (id, name, price_cents, currency, duration_months, published, seats) VALUES ('team','Team',49900,'inr',1,1,4);
    INSERT INTO plan_courses (plan_id, course_id) VALUES ('team','c-a');
    INSERT INTO subscriptions (user_id, plan_id, expires_at) VALUES
      ('${ME}','team','2999-01-01T00:00:00.000Z'),
      ('${BUDDY}','team','2999-01-01T00:00:00.000Z'),
      ('${OTHER}','team','2999-01-01T00:00:00.000Z');
    INSERT INTO plan_members (owner_id, plan_id, email) VALUES
      ('${ME}','team','pal@example.com'),
      ('${BUDDY}','team','me@example.com'),
      ('${BUDDY}','team','keep@example.com');
    INSERT INTO enrollments (user_id, course_id) VALUES ('${ME}','c-a'),('${OTHER}','c-a');
    INSERT INTO progress (user_id, course_id, lesson) VALUES ('${ME}','c-a',1),('${OTHER}','c-a',1);
    INSERT INTO learner_goals (user_id, course_id, goal) VALUES ('${ME}','c-a','build an agent'),('${OTHER}','c-a','other goal');
    INSERT INTO trial_enrollments (user_id, course_id) VALUES ('${ME}','c-a');
    INSERT INTO orders (user_id, course_id, amount, currency, status, provider_order_id, payment_id, paid_at) VALUES
      ('${ME}','c-a',49900,'inr','paid','order_me','pay_me','2026-12-01T00:00:00.000Z');
    INSERT INTO admin_audit (admin_email, action, target_user, course_id) VALUES ('boss@example.com','grant','${ME}','c-a');
    INSERT INTO "session" (id, expiresAt, token, createdAt, updatedAt, userId) VALUES
      ('s1','2027-01-01','st1','2026-12-01','2026-12-01','${ME}'),
      ('s2','2027-01-01','st2','2026-12-01','2026-12-01','${OTHER}');
    INSERT INTO meetings (id, owner_id, plan_id, creator_id, title, course_id, starts_at, created_at) VALUES
      ('${MEETING_MINE}','${ME}','team','${ME}','Mine','c-a',1,1),
      ('${MEETING_BUDDY}','${BUDDY}','team','${BUDDY}','Buddy','c-a',1,1);
    INSERT INTO meeting_members (meeting_id, user_id) VALUES
      ('${MEETING_MINE}','${ME}'),('${MEETING_MINE}','${OTHER}'),
      ('${MEETING_BUDDY}','${BUDDY}'),('${MEETING_BUDDY}','${ME}'),('${MEETING_BUDDY}','${OTHER}');
    INSERT INTO study_sessions (owner_id, plan_id, host_id, updated_at) VALUES
      ('${ME}','team','${ME}',1),
      ('${BUDDY}','team','${ME}',1),
      ('${BUDDY}','m-${MEETING_BUDDY}','${BUDDY}',1),
      ('${ME}','m-${MEETING_MINE}','${ME}',1);
    INSERT INTO study_peers (owner_id, plan_id, peer, user_id, seen_at) VALUES
      ('${BUDDY}','team','aaaaaaaa','${ME}',1),
      ('${BUDDY}','team','bbbbbbbb','${BUDDY}',1),
      ('${BUDDY}','m-${MEETING_BUDDY}','cccccccc','${OTHER}',1),
      ('${ME}','m-${MEETING_MINE}','dddddddd','${OTHER}',1);
    INSERT INTO study_signals (owner_id, plan_id, from_peer, to_peer, kind, payload, created_at) VALUES
      ('${BUDDY}','team','aaaaaaaa','bbbbbbbb','offer','x',1),
      ('${BUDDY}','team','bbbbbbbb','aaaaaaaa','answer','x',1),
      ('${BUDDY}','m-${MEETING_BUDDY}','cccccccc','bbbbbbbb','offer','x',1),
      ('${ME}','m-${MEETING_MINE}','dddddddd','dddddddd','ice','x',1);`);
}

const rows = (sql, ...p) => d1.sqlite.prepare(sql).all(...p);
const n = (sql, ...p) => Number(Object.values(rows(sql, ...p)[0])[0]);

test("delete account: the email must be typed exactly; anything else changes nothing", async () => {
  seedLearner();
  for (const body of [
    {},
    { confirm: "" },
    { confirm: "other@example.com" },
    { confirm: "DELETE" },
    { confirm: 123 },
    { confirm: ["me@example.com"] },
    { confirm: "me@example.com.evil" },
  ])
    await rej(deleteAccount(ME_USER, body), /type your email/i);
  // An account with no email address on file can never be confirmed, so it cannot be deleted by accident either.
  await rej(deleteAccount({ id: ME }, { confirm: "" }), /type your email/i);
  assert.equal(n("SELECT COUNT(*) FROM users WHERE id = ?", ME), 1);
  assert.equal(n("SELECT COUNT(*) FROM progress WHERE user_id = ?", ME), 1);
});

test("delete account: the typed email may differ in case and spaces", async () => {
  seedLearner();
  await deleteAccount(ME_USER, { confirm: "  Me@Example.COM " });
  assert.equal(n("SELECT COUNT(*) FROM users WHERE id = ?", ME), 0);
});

test("delete account: the learner and all their data are gone, nobody else's is touched", async () => {
  seedLearner();
  assert.deepEqual(
    await deleteAccount(ME_USER, { confirm: "me@example.com" }),
    {
      ok: true,
    },
  );
  // Drift guard: no table may keep a row that points at the deleted learner, whatever a future migration adds.
  const WHO = ["user_id", "userId", "owner_id", "creator_id", "host_id"];
  const tables = rows(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
  ).map((r) => r.name);
  const left = [];
  for (const t of tables)
    for (const col of rows(`PRAGMA table_info("${t}")`)
      .map((c) => c.name)
      .filter((c) => WHO.includes(c)))
      // Money records and the admin log are kept on purpose (and have no foreign key); see the next test.
      if (
        t !== "orders" &&
        n(`SELECT COUNT(*) FROM "${t}" WHERE "${col}" = ?`, ME) > 0
      )
        left.push(`${t}.${col}`);
  assert.deepEqual(left, []);
  assert.equal(n("SELECT COUNT(*) FROM users WHERE id = ?", ME), 0);
  // Sessions and Google link and AI-app grants went through the cascade: this browser is signed out at once.
  assert.equal(count("session", ME), 0);
  assert.equal(count("account", ME), 0);
  assert.equal(count("oauthConsent", ME), 0);
  assert.equal(count("oauthRefreshToken", ME), 0);
  assert.equal(count("oauthAccessToken", ME), 0);
  // The neighbours are untouched.
  assert.equal(
    n("SELECT COUNT(*) FROM users WHERE id IN (?, ?)", OTHER, BUDDY),
    2,
  );
  assert.equal(count("session", OTHER), 1);
  assert.equal(count("oauthConsent", OTHER), 1);
  assert.equal(n("SELECT COUNT(*) FROM progress WHERE user_id = ?", OTHER), 1);
  assert.equal(
    n("SELECT COUNT(*) FROM enrollments WHERE user_id = ?", OTHER),
    1,
  );
  assert.equal(
    n(
      "SELECT COUNT(*) FROM subscriptions WHERE user_id IN (?, ?)",
      OTHER,
      BUDDY,
    ),
    2,
  );
});

test("delete account: payment records and the admin log are kept", async () => {
  seedLearner();
  await deleteAccount(ME_USER, { confirm: "me@example.com" });
  const order = rows("SELECT * FROM orders WHERE user_id = ?", ME);
  assert.equal(order.length, 1);
  assert.equal(order[0].payment_id, "pay_me");
  assert.equal(
    n("SELECT COUNT(*) FROM admin_audit WHERE target_user = ?", ME),
    1,
  );
});

test("delete account: group study rooms and meetings are cleaned up", async () => {
  seedLearner();
  await deleteAccount(ME_USER, { confirm: "me@example.com" });
  // Meeting I made (and its member rows and its call rows) is gone; Buddy's meeting stays, minus my seat in it.
  assert.deepEqual(
    rows("SELECT id FROM meetings").map((r) => r.id),
    [MEETING_BUDDY],
  );
  assert.deepEqual(
    rows(
      "SELECT user_id FROM meeting_members WHERE meeting_id = ? ORDER BY user_id",
      MEETING_BUDDY,
    ).map((r) => r.user_id),
    [OTHER, BUDDY].sort(),
  );
  assert.equal(
    n(
      "SELECT COUNT(*) FROM meeting_members WHERE meeting_id = ?",
      MEETING_MINE,
    ),
    0,
  );
  // My call seat, my "leader" rows and every signal to or from my seat are gone; Buddy's own call stays.
  assert.deepEqual(
    rows("SELECT peer FROM study_peers ORDER BY peer").map((r) => r.peer),
    ["bbbbbbbb", "cccccccc"],
  );
  assert.deepEqual(
    rows("SELECT plan_id, host_id FROM study_sessions ORDER BY plan_id").map(
      (r) => `${r.plan_id}:${r.host_id}`,
    ),
    [`m-${MEETING_BUDDY}:${BUDDY}`],
  );
  assert.deepEqual(
    rows("SELECT from_peer, to_peer FROM study_signals").map(
      (r) => `${r.from_peer}>${r.to_peer}`,
    ),
    ["cccccccc>bbbbbbbb"],
  );
});

test("delete account: my email leaves other people's teams, without using up their seat changes", async () => {
  seedLearner();
  await deleteAccount(ME_USER, { confirm: "me@example.com" });
  assert.deepEqual(
    rows("SELECT email FROM plan_members WHERE owner_id = ?", BUDDY).map(
      (r) => r.email,
    ),
    ["keep@example.com"],
  );
  // The members I had added to my own plan went with my plan.
  assert.equal(
    n("SELECT COUNT(*) FROM plan_members WHERE owner_id = ?", ME),
    0,
  );
  assert.equal(n("SELECT COUNT(*) FROM plan_member_removals"), 0);
});

test("delete account: a second try after it is done is harmless", async () => {
  seedLearner();
  await deleteAccount(ME_USER, { confirm: "me@example.com" });
  assert.deepEqual(
    await deleteAccount(ME_USER, { confirm: "me@example.com" }),
    { ok: true },
  );
});
