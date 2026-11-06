// Two prices (India in INR, everyone else in USD), attacked: the REAL migrations, db.ts, pricing.ts, payments.ts, admin.ts and the account function on real
// SQLite. Only two outside sites are faked (global fetch): Razorpay and the fake sign-in server. Run: npm run test:payments
import { test, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { handleAccount } from "../../server/account.ts";
import { handleCourses } from "../../server/courses.ts";
import { handleRazorpayWebhook } from "../../server/webhook.ts";
import { verifyPayment } from "../../server/payments.ts";

const KEY_SECRET = "key_secret_for_tests";
const SUPA = "https://supa.test";
const mig = (n) => readFileSync(new URL(`../../migrations/${n}`, import.meta.url), "utf8");
const sign = (secret, text) => createHmac("sha256", secret).update(text).digest("hex");

let d1, env, tokens, rzpOrders, rzpPayments, rzpCalls;

beforeEach(() => {
  d1 = createD1();
  for (const f of ["0001_schema.sql", "0002_payments.sql", "0003_country_prices.sql", "0005_course_duration.sql", "0006_trial_enrollments.sql"]) d1.sqlite.exec(mig(f));
  d1.sqlite.exec(`
    INSERT INTO courses (id, title, published, price_cents, currency) VALUES
      ('paid-course', 'Paid course', 1, 1999, 'usd'),
      ('free-outside-india', 'Free outside India', 1, 0, 'usd');
    INSERT INTO course_prices (course_id, country, price_cents, currency) VALUES
      ('paid-course', 'IN', 49900, 'inr'),
      ('free-outside-india', 'IN', 29900, 'inr');`);
  env = {
    DB: d1,
    TEST_AUTH_URL: SUPA,
    ADMIN_EMAILS: "boss@example.com",
    RAZORPAY_WEBHOOK_SECRET: "hook_secret_for_tests",
    RAZORPAY_KEY_ID: "rzp_test_abc",
    RAZORPAY_KEY_SECRET: KEY_SECRET,
  };
  tokens = new Map();
  rzpOrders = 0;
  rzpCalls = [];
  rzpPayments = new Map();
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith(`${SUPA}/test-auth/user`)) {
      const user = tokens.get(String(init.headers?.Authorization ?? "").slice(7));
      return user ? Response.json(user) : new Response("{}", { status: 401 });
    }
    if (u.endsWith("/orders") && init.method === "POST") {
      const b = JSON.parse(init.body);
      rzpCalls.push(b);
      rzpOrders++;
      return Response.json({ id: `order_Test${rzpOrders}ABCDEF`, amount: b.amount, currency: b.currency });
    }
    const m = u.match(/\/payments\/(pay_[A-Za-z0-9]+)$/);
    if (m && rzpPayments.has(m[1])) return Response.json(rzpPayments.get(m[1]));
    return new Response("nope", { status: 404 });
  };
});

// ---- helpers ------------------------------------------------------------------------------------------
// A new person with a login token. Every test makes its own, so the per-minute limits never carry over.
function person(email = `${randomUUID().slice(0, 8)}@example.com`, confirmed = true) {
  const id = randomUUID();
  const token = `tok-${id}`;
  tokens.set(token, {
    id,
    email,
    email_confirmed_at: confirmed ? "2026-01-01T00:00:00Z" : null,
    app_metadata: { provider: "google", providers: ["google"] },
  });
  return { id, email, token };
}
const admin = () => person("boss@example.com");

// A request as Cloudflare would hand it over. `cf` stands for request.cf (not a header); `header` for cf-ipcountry.
function request(url, { token, body, cf, header, method = "POST" } = {}) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  if (header !== undefined) headers["cf-ipcountry"] = header;
  const req = new Request(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (cf !== undefined) Object.defineProperty(req, "cf", { value: cf });
  return req;
}
async function account(who, action, extra = {}, geo = {}) {
  const res = await handleAccount(
    request("https://x.test/api/account", { token: who.token, body: { action, ...extra }, ...geo }),
    env,
  );
  return { status: res.status, body: await res.json() };
}
const inIndia = { cf: { country: "IN" } };
const inUS = { cf: { country: "US" } };
const inFrance = { cf: { country: "FR" } };
const onTor = { cf: { country: "T1" } };
const unknownCountry = { cf: { country: "XX" } };

async function publicCourses(geo = {}, id) {
  const url = `https://x.test/api/courses${id ? `?id=${id}` : ""}`;
  const res = await handleCourses(request(url, { method: "GET", ...geo }), env);
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: JSON.parse(text), text };
}
const row = (sql, ...p) => d1.sqlite.prepare(sql).get(...p);
const rows = (sql, ...p) => d1.sqlite.prepare(sql).all(...p);
const checkout = (orderId, payId) => ({
  razorpay_order_id: orderId,
  razorpay_payment_id: payId,
  razorpay_signature: sign(KEY_SECRET, `${orderId}|${payId}`),
});
const enrolled = (u, c = "paid-course") =>
  row("SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?", u.id, c);
const pay = (orderId, payId, amount, currency, status = "captured") =>
  rzpPayments.set(payId, { id: payId, order_id: orderId, status, amount, currency });

// =========================================================================================================
describe("India pays in rupees, everyone else in dollars", () => {
  test("each visitor is charged the right amount in the right currency", async () => {
    const u = person();
    const seen = [];
    for (const geo of [inIndia, inUS, inFrance, onTor, unknownCountry, {}]) {
      const r = await account(u, "create_order", { course: "paid-course" }, geo);
      assert.equal(r.status, 200);
      seen.push([r.body.amount, r.body.currency]);
    }
    assert.deepEqual(seen, [
      [49900, "INR"],
      [1999, "USD"],
      [1999, "USD"], // Tor and unknown go to the (higher) dollar price, never to the cheaper rupee price
      [1999, "USD"],
      [1999, "USD"],
      [1999, "USD"],
    ]);
    assert.deepEqual(
      rzpCalls.map((c) => [c.amount, c.currency]),
      seen,
      "Razorpay was asked for exactly what the server decided",
    );
  });

  test("the public list and the course page agree with the checkout", async () => {
    for (const [geo, cents, cur] of [
      [inIndia, 49900, "INR"],
      [inUS, 1999, "USD"],
      [onTor, 1999, "USD"],
    ]) {
      const list = (await publicCourses(geo)).body.find((c) => c.id === "paid-course");
      const one = (await publicCourses(geo, "paid-course")).body;
      assert.deepEqual([list.price_cents, list.currency], [cents, cur]);
      assert.deepEqual([one.price_cents, one.currency], [cents, cur]);
    }
  });
});

describe("ATTACK: pretending to be in India (or not) to get the cheaper price", () => {
  test("a request body, a header and a query cannot move a US visitor into India", async () => {
    const u = person();
    const r = await account(
      u,
      "create_order",
      { course: "paid-course", country: "IN", currency: "inr", amount: 49900, priceCents: 100, region: "IN" },
      { cf: { country: "US" }, header: "IN" },
    );
    assert.deepEqual([r.body.amount, r.body.currency], [1999, "USD"]);
  });

  test("a US visitor who sends the rupee price as 'the price I saw' is refused and nothing reaches Razorpay", async () => {
    const u = person();
    const r = await account(
      u,
      "create_order",
      { course: "paid-course", expectedAmount: 49900, expectedCurrency: "INR" },
      inUS,
    );
    assert.equal(r.status, 409);
    assert.equal(rzpCalls.length, 0);
    assert.equal(rows("SELECT * FROM orders").length, 0);
  });

  test("an Indian visitor cannot pay the dollar price in rupees (or any mix) by lying about the price they saw", async () => {
    const u = person();
    for (const bad of [
      { expectedAmount: 1999, expectedCurrency: "INR" },
      { expectedAmount: 1999, expectedCurrency: "USD" },
      { expectedAmount: 499, expectedCurrency: "INR" },
    ]) {
      const r = await account(u, "create_order", { course: "paid-course", ...bad }, inIndia);
      assert.equal(r.status, 409, JSON.stringify(bad));
    }
    assert.equal(rzpCalls.length, 0);
  });

  test("switching country (VPN) between checkouts cannot get around the cap on unpaid orders", async () => {
    const u = person();
    const codes = [];
    for (let i = 0; i < 14; i++)
      codes.push(
        (await account(u, "create_order", { course: "paid-course" }, i % 2 ? inIndia : inUS)).status,
      );
    assert.ok(codes.filter((c) => c === 200).length <= 10, codes.join());
  });
});

describe("ATTACK: paying in the wrong currency", () => {
  test("a rupee order paid with a dollar-sized or dollar-currency payment unlocks nothing", async () => {
    const u = person();
    const o = (await account(u, "create_order", { course: "paid-course" }, inIndia)).body;
    assert.deepEqual([o.amount, o.currency], [49900, "INR"]);
    pay(o.orderId, "pay_Cheap0001", 1999, "USD"); // someone pays $19.99 against the ₹499 order
    await assert.rejects(
      () => verifyPayment(u.id, checkout(o.orderId, "pay_Cheap0001")),
      /could not be checked/,
    );
    pay(o.orderId, "pay_Cheap0002", 49900, "USD"); // right number, wrong currency ($499)
    await assert.rejects(
      () => verifyPayment(u.id, checkout(o.orderId, "pay_Cheap0002")),
      /could not be checked/,
    );
    pay(o.orderId, "pay_Cheap0003", 1999, "INR"); // right currency, dollar-sized number
    await assert.rejects(
      () => verifyPayment(u.id, checkout(o.orderId, "pay_Cheap0003")),
      /could not be checked/,
    );
    assert.equal(enrolled(u), undefined);
  });

  test("a dollar order paid with 1999 paise (₹19.99) unlocks nothing", async () => {
    const u = person();
    const o = (await account(u, "create_order", { course: "paid-course" }, inUS)).body;
    pay(o.orderId, "pay_Cheap0004", 1999, "INR");
    await assert.rejects(
      () => verifyPayment(u.id, checkout(o.orderId, "pay_Cheap0004")),
      /could not be checked/,
    );
    assert.equal(enrolled(u), undefined);
  });

  test("the webhook is just as strict about the currency", async () => {
    const u = person();
    const o = (await account(u, "create_order", { course: "paid-course" }, inIndia)).body;
    const send = async (amount, currency, id) => {
      const raw = JSON.stringify({
        event: "payment.captured",
        payload: { payment: { entity: { id, order_id: o.orderId, status: "captured", amount, currency } } },
      });
      return handleRazorpayWebhook(
        new Request("https://x.test/api/razorpay-webhook", {
          method: "POST",
          headers: { "x-razorpay-signature": sign("hook_secret_for_tests", raw) },
          body: raw,
        }),
        env,
      );
    };
    await send(49900, "USD", "pay_Hook00001");
    await send(1999, "INR", "pay_Hook00002");
    assert.equal(enrolled(u), undefined, "wrong currency or wrong size: still locked");
    await send(49900, "INR", "pay_Hook00003");
    assert.ok(enrolled(u), "the right payment opens it");
  });

  test("a correct rupee payment and a correct dollar payment both work, once", async () => {
    const a = person();
    const b = person();
    const oa = (await account(a, "create_order", { course: "paid-course" }, inIndia)).body;
    const ob = (await account(b, "create_order", { course: "paid-course" }, inUS)).body;
    pay(oa.orderId, "pay_Good00001", 49900, "INR");
    pay(ob.orderId, "pay_Good00002", 1999, "USD");
    assert.equal((await verifyPayment(a.id, checkout(oa.orderId, "pay_Good00001"))).status, "paid");
    assert.equal((await verifyPayment(b.id, checkout(ob.orderId, "pay_Good00002"))).status, "paid");
    assert.ok(enrolled(a) && enrolled(b));
  });
});

describe("free outside India", () => {
  test("a US visitor enrolls free, an Indian visitor must pay, and nobody gets in through the wrong door", async () => {
    const us = person();
    const inn = person();
    assert.equal((await account(us, "enroll", { course: "free-outside-india" }, inUS)).status, 200);
    assert.ok(enrolled(us, "free-outside-india"));
    const blocked = await account(inn, "enroll", { course: "free-outside-india" }, inIndia);
    assert.equal(blocked.status, 402);
    assert.equal(enrolled(inn, "free-outside-india"), undefined);
    const pay1 = await account(inn, "create_order", { course: "free-outside-india" }, inIndia);
    assert.deepEqual([pay1.body.amount, pay1.body.currency], [29900, "INR"]);
    const free = await account(person(), "create_order", { course: "free-outside-india" }, inUS);
    assert.equal(free.status, 400, "a free course cannot be 'bought'");
  });
});

describe("ATTACK: the admin prices", () => {
  test("only a confirmed admin can set the India price, and a typo or a currency switch needs confirmation", async () => {
    const learner = person();
    const set = (who, extra) =>
      account(who, "admin_set_country_price", { course: "paid-course", country: "IN", ...extra });
    assert.equal((await set(learner, { priceCents: 100, currency: "inr" })).status, 403);
    assert.equal(
      row("SELECT price_cents FROM course_prices WHERE country = 'IN' AND course_id = 'paid-course'")
        .price_cents,
      49900,
    );
    const boss = admin();
    assert.equal((await set(boss, { priceCents: 59900, currency: "inr" })).status, 200);
    assert.equal((await set(boss, { priceCents: 599, currency: "inr" })).status, 409, "100x typo");
    assert.equal((await set(boss, { priceCents: 59900, currency: "usd" })).status, 409, "currency switch");
    for (const bad of [
      { priceCents: 0, currency: "inr" },
      { priceCents: 50, currency: "inr" },
      { priceCents: -1, currency: "inr" },
      { priceCents: 1.5, currency: "inr" },
      { priceCents: "499", currency: "inr" },
      { priceCents: 49900, currency: "xyz" },
      { priceCents: 49900, currency: "inr; DROP TABLE courses" },
      { priceCents: 49900, currency: "inr", country: "ZZ" },
      { priceCents: 49900, currency: "inr", country: "IN'--" },
    ])
      assert.equal((await set(boss, bad)).status, 400, JSON.stringify(bad));
    assert.ok(rows("SELECT * FROM courses").length === 2, "tables intact");
  });

  test("removing the India price sends India to the dollar price at once", async () => {
    const boss = admin();
    assert.equal(
      (await account(boss, "admin_remove_country_price", { course: "paid-course", country: "IN" })).status,
      200,
    );
    const o = (await account(person(), "create_order", { course: "paid-course" }, inIndia)).body;
    assert.deepEqual([o.amount, o.currency], [1999, "USD"]);
  });

  test("every price change is in the audit log", async () => {
    const boss = admin();
    await account(boss, "admin_set_country_price", {
      course: "paid-course",
      country: "IN",
      priceCents: 39900,
      currency: "inr",
    });
    await account(boss, "admin_set_price", { course: "paid-course", priceCents: 2499, currency: "usd" });
    assert.equal(rows("SELECT * FROM admin_audit WHERE action = 'price'").length, 2);
  });
});
