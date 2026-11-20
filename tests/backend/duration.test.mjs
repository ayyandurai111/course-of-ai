// Course access period (6 months or 1 year), checked end to end: the REAL migrations, db.ts, dates.ts, payments.ts,
// admin.ts, account.ts and mcp.ts on real SQLite. Only Razorpay and the sign-in server are faked (global fetch).
// Run: npm run test:payments
import { test, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { handleAccount } from "../../server/account.ts";
import { handleMcp } from "../../server/mcp.ts";
import { handleRazorpayWebhook } from "../../server/webhook.ts";
import { addMonths, daysLeft, expiryFor, isDuration, isExpired } from "../../server/dates.ts";

const KEY_SECRET = "key_secret_for_tests";
const HOOK_SECRET = "hook_secret_for_tests";
const AUTH = "https://auth.test";
const mig = (n) => readFileSync(new URL(`../../migrations/${n}`, import.meta.url), "utf8");
const sign = (secret, text) => createHmac("sha256", secret).update(text).digest("hex");
const DAY = 24 * 3600 * 1000;

let d1, env, tokens, rzpOrders, rzpPayments;

beforeEach(() => {
  d1 = createD1();
  for (const f of [
    "0001_schema.sql",
    "0002_payments.sql",
    "0003_country_prices.sql",
    "0005_course_duration.sql",
    "0006_trial_enrollments.sql", "0007_lessons_start_at_1.sql", "0008_drop_exercise.sql", "0009_lesson_gates.sql", "0010_question_asked.sql",
  ])
    d1.sqlite.exec(mig(f));
  d1.sqlite.exec(`
    INSERT INTO courses (id, title, published, price_cents, currency) VALUES
      ('paid-year', 'Paid, one year', 1, 49900, 'inr'),
      ('free-year', 'Free, one year', 1, 0, 'inr');
    INSERT INTO courses (id, title, published, price_cents, currency, duration_months) VALUES
      ('paid-half', 'Paid, six months', 1, 29900, 'inr', 6);
    INSERT INTO lessons (course_id, number, title, header, steps, files) VALUES
      ('paid-year', 1, 'Lesson 1: Start', 'h', '["s"]', '{}'),
      ('paid-year', 3, 'Lesson 3: Paid', 'h', '["s"]', '{}');`);
  env = {
    DB: d1,
    TEST_AUTH_URL: AUTH,
    ADMIN_EMAILS: "boss@example.com",
    RAZORPAY_WEBHOOK_SECRET: HOOK_SECRET,
    RAZORPAY_KEY_ID: "rzp_test_abc",
    RAZORPAY_KEY_SECRET: KEY_SECRET,
  };
  tokens = new Map();
  rzpOrders = 0;
  rzpPayments = new Map();
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith(`${AUTH}/test-auth/user`)) {
      const user = tokens.get(String(init.headers?.Authorization ?? "").slice(7));
      return user ? Response.json(user) : new Response("{}", { status: 401 });
    }
    if (u.endsWith("/orders") && init.method === "POST") {
      const b = JSON.parse(init.body);
      rzpOrders++;
      return Response.json({
        id: `order_Test${rzpOrders}ABCDEF`,
        amount: b.amount,
        currency: b.currency,
      });
    }
    const m = u.match(/\/payments\/(pay_[A-Za-z0-9]+)$/);
    if (m && rzpPayments.has(m[1])) return Response.json(rzpPayments.get(m[1]));
    return new Response("nope", { status: 404 });
  };
});

// ---- helpers ---------------------------------------------------------------------------------------------
function person(email = `${randomUUID().slice(0, 8)}@example.com`) {
  const id = randomUUID();
  const token = `tok-${id}`;
  // An AI app's token carries a client_id claim; the website never accepts it and the MCP door needs it.
  const mcpToken = `h.${Buffer.from(JSON.stringify({ client_id: "app" })).toString("base64url")}.${id}`;
  const who = {
    id,
    email,
    email_confirmed_at: "2026-01-01T00:00:00Z",
    app_metadata: { provider: "google", providers: ["google"] },
  };
  tokens.set(token, who);
  tokens.set(mcpToken, who);
  return { id, email, token, mcpToken };
}
const admin = () => person("boss@example.com");
const account = async (who, action, extra = {}) => {
  const res = await handleAccount(
    new Request("https://x.test/api/account", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${who.token}`,
      },
      body: JSON.stringify({ action, ...extra }),
    }),
    env,
  );
  return { status: res.status, body: await res.json() };
};
const courseOf = (status, id) => status.body.courses.find((c) => c.id === id);
let rpcId = 0;
const mcp = async (who, name, args = {}) => {
  const res = await handleMcp(
    new Request("https://x.test/mcp", {
      method: "POST",
      headers: {
        authorization: `Bearer ${who.mcpToken}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: ++rpcId,
        method: "tools/call",
        params: { name, arguments: args },
      }),
    }),
    env,
  );
  const text = await res.text();
  const data = JSON.parse(text.match(/^data: (.*)$/m)?.[1] ?? text);
  return data?.result?.content?.[0]?.text ?? "";
};
const row = (sql, ...p) => d1.sqlite.prepare(sql).get(...p);
const rows = (sql, ...p) => d1.sqlite.prepare(sql).all(...p);
const enrolled = (u, c) => row("SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?", u.id, c);
const checkout = (orderId, payId) => ({
  razorpay_order_id: orderId,
  razorpay_payment_id: payId,
  razorpay_signature: sign(KEY_SECRET, `${orderId}|${payId}`),
});
// Make a person's enrollment already over (or end at a chosen time), without waiting a year.
const endAccess = (u, c, iso = new Date(Date.now() - DAY).toISOString()) =>
  d1.sqlite
    .prepare("UPDATE enrollments SET expires_at = ? WHERE user_id = ? AND course_id = ?")
    .run(iso, u.id, c);
// Buy a course through the real create_order + verify_payment doors.
async function buy(u, course, payId) {
  const o = await account(u, "create_order", { course });
  assert.equal(o.status, 200, JSON.stringify(o.body));
  rzpPayments.set(payId, {
    id: payId,
    order_id: o.body.orderId,
    status: "captured",
    amount: o.body.amount,
    currency: o.body.currency,
  });
  return {
    o: o.body,
    v: await account(u, "verify_payment", checkout(o.body.orderId, payId)),
  };
}
const near = (iso, ms, slack = 60_000) =>
  assert.ok(Math.abs(Date.parse(iso) - ms) < slack, `${iso} is not near ${new Date(ms).toISOString()}`);

// =========================================================================================================
describe("the date rules", () => {
  test("only 6 and 12 are valid periods", () => {
    assert.equal(isDuration(6), true);
    assert.equal(isDuration(12), true);
    for (const bad of [0, 1, 3, 9, 24, "6", "12", null, undefined, 6.5, NaN])
      assert.equal(isDuration(bad), false, String(bad));
  });
  test("adding months keeps the day, and never spills into the next month", () => {
    assert.equal(addMonths(Date.UTC(2026, 0, 15, 10), 6), "2026-07-15T10:00:00.000Z");
    assert.equal(addMonths(Date.UTC(2026, 0, 15, 10), 12), "2027-01-15T10:00:00.000Z");
    assert.equal(addMonths(Date.UTC(2026, 7, 31), 6), "2027-02-28T00:00:00.000Z"); // 31 Aug + 6 months
    assert.equal(addMonths(Date.UTC(2023, 7, 31), 6), "2024-02-29T00:00:00.000Z"); // a leap year
    assert.equal(addMonths(Date.UTC(2024, 1, 29), 12), "2025-02-28T00:00:00.000Z"); // 29 Feb + 1 year
    assert.equal(addMonths(Date.UTC(2026, 10, 30), 6), "2027-05-30T00:00:00.000Z");
  });
  test("an unknown duration falls back to one year", () => {
    const now = Date.UTC(2026, 0, 1);
    assert.equal(expiryFor(undefined, now), "2027-01-01T00:00:00.000Z");
    assert.equal(expiryFor(7, now), "2027-01-01T00:00:00.000Z");
    assert.equal(expiryFor(6, now), "2026-07-01T00:00:00.000Z");
  });
  test("expired means the end moment has passed; no end date never expires", () => {
    const now = Date.UTC(2026, 5, 1);
    assert.equal(isExpired(null, now), false);
    assert.equal(isExpired(undefined, now), false);
    assert.equal(isExpired("", now), false);
    assert.equal(isExpired(new Date(now + 1000).toISOString(), now), false);
    assert.equal(isExpired(new Date(now).toISOString(), now), true, "at the exact end moment it is over");
    assert.equal(isExpired(new Date(now - 1000).toISOString(), now), true);
    assert.equal(daysLeft(new Date(now + 1000).toISOString(), now), 1, "less than a day left counts as 1");
    assert.equal(daysLeft(new Date(now + 5 * DAY).toISOString(), now), 5);
    assert.equal(daysLeft(new Date(now - DAY).toISOString(), now), 0);
    assert.equal(daysLeft(null, now), null);
  });
});

describe("the database", () => {
  test("a course starts at 1 year; only 6 and 12 are accepted by the database itself", () => {
    assert.equal(row("SELECT duration_months AS m FROM courses WHERE id = 'free-year'").m, 12);
    assert.equal(row("SELECT duration_months AS m FROM courses WHERE id = 'paid-half'").m, 6);
    for (const bad of [0, 3, 9, 24])
      assert.throws(
        () => d1.sqlite.exec(`UPDATE courses SET duration_months = ${bad} WHERE id = 'free-year'`),
        /CHECK constraint/,
      );
  });
  test("enrollments made before the migration keep no end date; the audit log accepts 'duration'", () => {
    const old = createD1();
    for (const f of ["0001_schema.sql", "0002_payments.sql", "0003_country_prices.sql"])
      old.sqlite.exec(mig(f));
    const id = randomUUID();
    old.sqlite.exec(`
      INSERT INTO users (id, email) VALUES ('${id}', 'old@example.com');
      INSERT INTO courses (id, title) VALUES ('c', 'C');
      INSERT INTO enrollments (user_id, course_id, source) VALUES ('${id}', 'c', 'razorpay');
      INSERT INTO admin_audit (admin_email, action) VALUES ('boss@example.com', 'price');`);
    old.sqlite.exec(mig("0005_course_duration.sql"));
    const e = old.sqlite.prepare("SELECT expires_at, status, source FROM enrollments").get();
    assert.equal(e.expires_at, null, "nobody loses a course they already own");
    assert.equal(e.status, "active");
    assert.equal(
      old.sqlite.prepare("SELECT COUNT(*) AS n FROM admin_audit").get().n,
      1,
      "old audit rows are kept",
    );
    old.sqlite.exec("INSERT INTO admin_audit (admin_email, action) VALUES ('boss@example.com', 'duration')");
    assert.equal(old.sqlite.prepare("SELECT duration_months AS m FROM courses").get().m, 12);
  });
});

describe("buying sets the end date from the course's period", () => {
  test("a one-year course ends in one year, a six-month course in six months", async () => {
    const u = person();
    const a = await buy(u, "paid-year", "pay_Year00001");
    assert.equal(a.v.body.status, "paid");
    near(enrolled(u, "paid-year").expires_at, Date.parse(addMonths(Date.now(), 12)));
    const b = await buy(u, "paid-half", "pay_Half00001");
    assert.equal(b.v.body.status, "paid");
    near(enrolled(u, "paid-half").expires_at, Date.parse(addMonths(Date.now(), 6)));
  });
  test("the webhook sets the same end date as the browser would", async () => {
    const u = person();
    const o = await account(u, "create_order", { course: "paid-half" });
    const raw = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_Hook00001",
            order_id: o.body.orderId,
            status: "captured",
            amount: o.body.amount,
            currency: o.body.currency,
          },
        },
      },
    });
    const res = await handleRazorpayWebhook(
      new Request("https://x.test/api/razorpay-webhook", {
        method: "POST",
        headers: { "x-razorpay-signature": sign(HOOK_SECRET, raw) },
        body: raw,
      }),
      env,
    );
    assert.equal(res.status, 200);
    near(enrolled(u, "paid-half").expires_at, Date.parse(addMonths(Date.now(), 6)));
  });
  test("a free course also gets an end date", async () => {
    const u = person();
    const r = await account(u, "enroll", { course: "free-year" });
    assert.equal(r.status, 200);
    near(enrolled(u, "free-year").expires_at, Date.parse(addMonths(Date.now(), 12)));
  });
  test("changing the period later does not touch people who already have the course", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Keep00001");
    const before = enrolled(u, "paid-year").expires_at;
    const boss = admin();
    assert.equal(
      (
        await account(boss, "admin_set_duration", {
          course: "paid-year",
          months: 6,
        })
      ).status,
      200,
    );
    assert.equal(enrolled(u, "paid-year").expires_at, before);
    const v = person();
    await buy(v, "paid-year", "pay_Keep00002");
    near(enrolled(v, "paid-year").expires_at, Date.parse(addMonths(Date.now(), 6)));
  });
});

describe("the dashboard shows the access period, and the course turns off at the end", () => {
  test("an active course reports its end date and days left; an admin has no end date", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Dash00001");
    const c = courseOf(await account(u, "status"), "paid-year");
    assert.equal(c.enrolled, true);
    assert.equal(c.durationMonths, 12);
    assert.equal(c.expiredAt, null);
    assert.ok(c.daysLeft >= 364 && c.daysLeft <= 367, `daysLeft ${c.daysLeft}`);
    assert.equal(c.expiresAt, enrolled(u, "paid-year").expires_at);
    const boss = courseOf(await account(admin(), "status"), "paid-year");
    assert.equal(boss.enrolled, true);
    assert.equal(boss.expiresAt, null);
    assert.equal(boss.daysLeft, null);
  });
  test("a course not bought shows the period but no end date", async () => {
    const c = courseOf(await account(person(), "status"), "paid-half");
    assert.equal(c.enrolled, false);
    assert.equal(c.durationMonths, 6);
    assert.equal(c.expiresAt, null);
    assert.equal(c.expiredAt, null);
  });
  test("one second before the end it is on; after the end it is off, on the website and in the AI app", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Edge00001");
    endAccess(u, "paid-year", new Date(Date.now() + 5_000).toISOString());
    assert.equal(courseOf(await account(u, "status"), "paid-year").enrolled, true);
    assert.match(await mcp(u, "roadmap", { course: "paid-year" }), /Lesson 3/);

    endAccess(u, "paid-year"); // yesterday
    const c = courseOf(await account(u, "status"), "paid-year");
    assert.equal(c.enrolled, false);
    assert.equal(c.lessons.length, 0, "no lesson list for a course that is off");
    assert.equal(c.progress, undefined);
    assert.equal(c.expiredAt, enrolled(u, "paid-year").expires_at);
    assert.equal(c.expiresAt, null);
    assert.equal((await account(u, "status")).body.hasEnrollment, false);
    assert.match(
      await mcp(u, "open_lesson", { course: "paid-year", lesson: 3 }),
      /not enrolled|free trial|buy/i,
    );
    assert.doesNotMatch(await mcp(u, "open_lesson", { course: "paid-year", lesson: 3 }), /Lesson 3: Paid/);
  });
  test("an ended course keeps the free trial lessons, and progress is kept", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Trial0001");
    d1.sqlite
      .prepare("INSERT INTO progress (user_id, course_id, lesson) VALUES (?, 'paid-year', 1)")
      .run(u.id);
    endAccess(u, "paid-year");
    assert.equal(rows("SELECT * FROM progress WHERE user_id = ?", u.id).length, 1);
    assert.match(await mcp(u, "my_courses"), /paid-year/);
  });
  test("a revoked learner is not shown as expired", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Revk00001");
    d1.sqlite.prepare("UPDATE enrollments SET status = 'revoked' WHERE user_id = ?").run(u.id);
    endAccess(u, "paid-year");
    const c = courseOf(await account(u, "status"), "paid-year");
    assert.equal(c.enrolled, false);
    assert.equal(c.expiredAt, null, "revoked is not the same as ended");
  });
});

describe("renewing", () => {
  test("a learner who still has time cannot pay again", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Dup000001");
    const again = await account(u, "create_order", { course: "paid-year" });
    assert.equal(again.status, 409);
  });
  test("after the end, paying again starts a new period and opens the course", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Old000001");
    endAccess(u, "paid-year");
    const r = await buy(u, "paid-year", "pay_New000001");
    assert.equal(r.v.body.status, "paid");
    const e = enrolled(u, "paid-year");
    near(e.expires_at, Date.parse(addMonths(Date.now(), 12)));
    assert.equal(e.status, "active");
    assert.equal(e.payment_id, "pay_New000001");
    assert.equal(courseOf(await account(u, "status"), "paid-year").enrolled, true);
    assert.equal(rows("SELECT * FROM orders WHERE status = 'paid' AND user_id = ?", u.id).length, 2);
  });
  test("a replay of the renewal (browser plus webhook) renews once, not twice", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Old000002");
    endAccess(u, "paid-year");
    const { o } = await buy(u, "paid-year", "pay_New000002");
    const first = enrolled(u, "paid-year").expires_at;
    await account(u, "verify_payment", checkout(o.orderId, "pay_New000002"));
    assert.equal(enrolled(u, "paid-year").expires_at, first);
  });
  test("refunding the OLD payment does not switch off the renewed period", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Old000003");
    endAccess(u, "paid-year");
    await buy(u, "paid-year", "pay_New000003");
    const raw = JSON.stringify({
      event: "refund.processed",
      payload: {
        refund: { entity: { payment_id: "pay_Old000003", amount: 49900 } },
      },
    });
    await handleRazorpayWebhook(
      new Request("https://x.test/api/razorpay-webhook", {
        method: "POST",
        headers: { "x-razorpay-signature": sign(HOOK_SECRET, raw) },
        body: raw,
      }),
      env,
    );
    assert.equal(enrolled(u, "paid-year").status, "active");
  });
  test("a revoked learner still cannot get back in by paying", async () => {
    const u = person();
    await buy(u, "paid-year", "pay_Rvk000001");
    d1.sqlite.prepare("UPDATE enrollments SET status = 'revoked' WHERE user_id = ?").run(u.id);
    assert.equal((await account(u, "create_order", { course: "paid-year" })).status, 403);
  });
  test("a free course whose time ran out can be taken again", async () => {
    const u = person();
    await account(u, "enroll", { course: "free-year" });
    endAccess(u, "free-year");
    assert.equal(courseOf(await account(u, "status"), "free-year").enrolled, false);
    await account(u, "enroll", { course: "free-year" });
    assert.equal(courseOf(await account(u, "status"), "free-year").enrolled, true);
    near(enrolled(u, "free-year").expires_at, Date.parse(addMonths(Date.now(), 12)));
  });
});

describe("the admin sets the period", () => {
  test("only 6 months or 1 year is accepted", async () => {
    const boss = admin();
    for (const months of [0, 1, 3, 9, 24, "6", "12", null, 6.5, -6, true, [6], {}]) {
      const r = await account(boss, "admin_set_duration", {
        course: "paid-year",
        months,
      });
      assert.equal(r.status, 400, `months=${JSON.stringify(months)}`);
    }
    assert.equal((await account(boss, "admin_set_duration", { course: "paid-year" })).status, 400);
    assert.equal(row("SELECT duration_months AS m FROM courses WHERE id = 'paid-year'").m, 12);
  });
  test("an unknown or malformed course is refused", async () => {
    const boss = admin();
    assert.equal((await account(boss, "admin_set_duration", { course: "nope", months: 6 })).status, 404);
    assert.equal((await account(boss, "admin_set_duration", { course: "../x", months: 6 })).status, 400);
    assert.equal((await account(boss, "admin_set_duration", { months: 6 })).status, 400);
  });
  test("only an admin can do it", async () => {
    const r = await account(person(), "admin_set_duration", {
      course: "paid-year",
      months: 6,
    });
    assert.equal(r.status, 403);
    assert.equal(row("SELECT duration_months AS m FROM courses WHERE id = 'paid-year'").m, 12);
  });
  test("a change is saved and written to the audit log; the same value is not logged", async () => {
    const boss = admin();
    assert.equal(
      (
        await account(boss, "admin_set_duration", {
          course: "paid-year",
          months: 6,
        })
      ).status,
      200,
    );
    assert.equal(row("SELECT duration_months AS m FROM courses WHERE id = 'paid-year'").m, 6);
    const log = rows("SELECT * FROM admin_audit WHERE action = 'duration'");
    assert.equal(log.length, 1);
    assert.deepEqual(JSON.parse(log[0].detail), { from: 12, to: 6 });
    assert.equal(log[0].course_id, "paid-year");
    const same = await account(boss, "admin_set_duration", {
      course: "paid-year",
      months: 6,
    });
    assert.equal(same.body.unchanged, true);
    assert.equal(rows("SELECT * FROM admin_audit WHERE action = 'duration'").length, 1);
    const act = await account(boss, "admin_activity");
    assert.match(
      act.body.audit.find((a) => a.action === "duration").note,
      /1 year → 6 months|1 year.*6 months/,
    );
  });
  test("the Orders & prices tab reports each course's period", async () => {
    const boss = admin();
    const ov = await account(boss, "admin_orders");
    const by = Object.fromEntries(ov.body.courses.map((c) => [c.id, c.durationMonths]));
    assert.deepEqual(by, { "paid-year": 12, "free-year": 12, "paid-half": 6 });
  });
  test("granting access gives the course's period; granting again after the end gives a new one", async () => {
    const boss = admin();
    const u = person();
    await account(u, "status"); // makes the learner exist
    assert.equal(
      (
        await account(boss, "admin_set_access", {
          mode: "grant",
          user: u.id,
          course: "paid-half",
        })
      ).status,
      200,
    );
    near(enrolled(u, "paid-half").expires_at, Date.parse(addMonths(Date.now(), 6)));
    assert.equal(
      (
        await account(boss, "admin_set_access", {
          mode: "grant",
          user: u.id,
          course: "paid-half",
        })
      ).status,
      409,
      "still has time: nothing to grant",
    );
    endAccess(u, "paid-half");
    assert.equal(
      (
        await account(boss, "admin_set_access", {
          mode: "grant",
          user: u.id,
          course: "paid-half",
        })
      ).status,
      200,
    );
    assert.equal(courseOf(await account(u, "status"), "paid-half").enrolled, true);
  });
  test("restoring revoked access: keeps the end date while there is time, starts a new period if it passed", async () => {
    const boss = admin();
    const u = person();
    await buy(u, "paid-year", "pay_Rest00001");
    const keep = enrolled(u, "paid-year").expires_at;
    const set = (mode) =>
      account(boss, "admin_set_access", {
        mode,
        user: u.id,
        course: "paid-year",
      });
    assert.equal((await set("revoke")).status, 200);
    assert.equal((await set("restore")).status, 200);
    assert.equal(enrolled(u, "paid-year").expires_at, keep);
    assert.equal((await set("revoke")).status, 200);
    endAccess(u, "paid-year");
    assert.equal((await set("restore")).status, 200);
    near(enrolled(u, "paid-year").expires_at, Date.parse(addMonths(Date.now(), 12)));
    assert.equal(courseOf(await account(u, "status"), "paid-year").enrolled, true);
  });
  test("expired learners are not counted as active in the admin numbers, and the panel says so", async () => {
    const boss = admin();
    const u = person();
    await buy(u, "paid-year", "pay_Cnt000001");
    const count = async () => (await account(boss, "admin_overview")).body.kpis.enrollments;
    assert.equal(await count(), 1);
    endAccess(u, "paid-year");
    assert.equal(await count(), 0);
    const l = await account(boss, "admin_learner", { user: u.id });
    assert.equal(l.body.courses[0].expired, true);
    assert.equal(l.body.courses[0].expiresAt, enrolled(u, "paid-year").expires_at);
  });
});

describe("older enrollments with no end date", () => {
  test("they never expire and show no end date", async () => {
    const u = person();
    await account(u, "status");
    d1.sqlite
      .prepare("INSERT INTO enrollments (user_id, course_id, source) VALUES (?, 'paid-year', 'razorpay')")
      .run(u.id);
    const c = courseOf(await account(u, "status"), "paid-year");
    assert.equal(c.enrolled, true);
    assert.equal(c.expiresAt, null);
    assert.equal(c.daysLeft, null);
    assert.equal((await account(u, "create_order", { course: "paid-year" })).status, 409);
  });
});
