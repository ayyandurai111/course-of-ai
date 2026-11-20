// Country prices: the REAL migrations, db.ts, pricing.ts, payments.ts, admin.ts and the account function on real
// SQLite. Only two outside sites are faked (global fetch): Razorpay and the fake sign-in server. Run: npm run test:payments
import { test, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { handleAccount } from "../../server/account.ts";
import { handleCourses } from "../../server/courses.ts";
import { countryOf, COUNTRY_CODES } from "../../server/countries.ts";
import { isBigChange } from "../../server/admin.ts";
import { createOrder, verifyPayment } from "../../server/payments.ts";

const KEY_SECRET = "key_secret_for_tests";
const SUPA = "https://supa.test";
const mig = (n) => readFileSync(new URL(`../../migrations/${n}`, import.meta.url), "utf8");
const sign = (secret, text) => createHmac("sha256", secret).update(text).digest("hex");

let d1, env, tokens, rzpOrders, rzpPayments, rzpCalls;

beforeEach(() => {
  d1 = createD1();
  for (const f of ["0001_schema.sql", "0002_payments.sql", "0003_country_prices.sql", "0005_course_duration.sql", "0006_trial_enrollments.sql", "0007_lessons_start_at_1.sql", "0008_drop_exercise.sql", "0009_lesson_gates.sql", "0010_question_asked.sql"]) d1.sqlite.exec(mig(f));
  d1.sqlite.exec(`
    INSERT INTO courses (id, title, published, price_cents, currency) VALUES
      ('paid-course', 'Paid course', 1, 49900, 'inr'),
      ('free-course', 'Free course', 1, 0, 'usd'),
      ('draft-course', 'Draft', 0, 49900, 'inr');
    INSERT INTO course_prices (course_id, country, price_cents, currency) VALUES
      ('paid-course', 'IN', 29900, 'inr'),
      ('paid-course', 'US', 1999, 'usd'),
      ('free-course', 'IN', 9900, 'inr');`);
  env = {
    DB: d1,
    TEST_AUTH_URL: SUPA,
    ADMIN_EMAILS: "boss@example.com",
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

async function publicCourses(geo = {}, id) {
  const url = `https://x.test/api/courses${id ? `?id=${id}` : ""}`;
  const res = await handleCourses(request(url, { method: "GET", ...geo }), env);
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: JSON.parse(text), text };
}
const row = (sql, ...p) => d1.sqlite.prepare(sql).get(...p);
const rows = (sql, ...p) => d1.sqlite.prepare(sql).all(...p);
const audits = () => rows("SELECT * FROM admin_audit ORDER BY created_at");
const specialPrice = (c, k) => row("SELECT * FROM course_prices WHERE course_id = ? AND country = ?", c, k);
const checkout = (orderId, payId) => ({
  razorpay_order_id: orderId,
  razorpay_payment_id: payId,
  razorpay_signature: sign(KEY_SECRET, `${orderId}|${payId}`),
});

// =========================================================================================================
describe("migration 0003: the database refuses a wrong price row", () => {
  const bad = (sql, pattern = /constraint/i) => assert.throws(() => d1.sqlite.exec(sql), pattern);
  const ins = (country, cents, cur) =>
    `INSERT INTO course_prices (course_id, country, price_cents, currency) VALUES ('draft-course', '${country}', ${cents}, '${cur}')`;

  test("a good row is accepted", () => {
    d1.sqlite.exec(ins("DE", 100, "eur"));
    assert.equal(specialPrice("draft-course", "DE").price_cents, 100);
  });
  test("the country must be two upper case letters", () => {
    for (const c of ["in", "IND", "I", "", "1N", "I N", "İN"]) bad(ins(c, 500, "inr"));
  });
  test("the price is between 1.00 and 1,00,000.00: never free, never negative, never huge", () => {
    for (const p of [0, 99, -5, 10000001]) bad(ins("DE", p, "eur"));
    d1.sqlite.exec(ins("DE", 10000000, "eur"));
  });
  test("the currency is three lower case letters", () => {
    for (const c of ["EUR", "eu", "euro", "e1r", ""]) bad(ins("DE", 500, c));
  });
  test("a price needs a real course, and one price per country", () => {
    bad(
      `INSERT INTO course_prices (course_id, country, price_cents, currency) VALUES ('nope', 'DE', 500, 'eur')`,
    );
    bad(ins("IN", 500, "inr").replace("draft-course", "paid-course"));
  });
  test("deleting a course removes its country prices", () => {
    d1.sqlite.exec("DELETE FROM courses WHERE id = 'paid-course'");
    assert.equal(rows("SELECT * FROM course_prices WHERE course_id = 'paid-course'").length, 0);
  });
  test("the country saved with an order is checked too", () => {
    let n = 0;
    const o = (country) =>
      `INSERT INTO orders (user_id, course_id, amount, currency, provider_order_id, country) VALUES ('u','c',100,'INR','order_${++n}', ${country})`;
    d1.sqlite.exec(o("NULL"));
    d1.sqlite.exec(o("'IN'"));
    bad(o("'in'"));
    bad(o("'India'"));
  });
});

// =========================================================================================================
describe("which country is the visitor in? (decided by Cloudflare, never by the page)", () => {
  test("request.cf wins over the header, so a forged header changes nothing", () => {
    assert.equal(countryOf(request("https://x.test/", { cf: { country: "IN" }, header: "US" })), "IN");
  });
  test("the header is used when there is no cf object (local run)", () => {
    assert.equal(countryOf(request("https://x.test/", { header: "us" })), "US");
  });
  test("unknown, Tor, junk and empty values mean: no country (the default price)", () => {
    for (const v of ["XX", "T1", "ZZ", "", "USA", "U", " ", "<script>", "IN; DROP TABLE courses"])
      assert.equal(countryOf(request("https://x.test/", { header: v })), "", JSON.stringify(v));
    assert.equal(countryOf(request("https://x.test/")), "");
    assert.equal(countryOf(request("https://x.test/", { cf: { country: 5 } })), "");
  });
  test("the country list is clean: 250 unique upper case codes", () => {
    assert.equal(COUNTRY_CODES.length, 250);
    assert.equal(new Set(COUNTRY_CODES).size, 250);
    for (const c of COUNTRY_CODES) assert.match(c, /^[A-Z]{2}$/);
    for (const must of ["IN", "US", "GB", "AE", "SG", "XK"]) assert.ok(COUNTRY_CODES.includes(must), must);
  });
  test("the website's country list is the same as the server's", () => {
    const read = (p) =>
      [...readFileSync(new URL(p, import.meta.url), "utf8").matchAll(/^ {2}"([A-Z]{2})",$/gm)].map(
        (m) => m[1],
      );
    assert.deepEqual(read("../../apps/web/src/lib/countries.ts"), read("../../server/countries.ts"));
  });
});

// =========================================================================================================
describe("the price a visitor SEES", () => {
  test("the public list shows each country its own price, and everyone else the default", async () => {
    const price = async (geo) => (await publicCourses(geo)).body.find((c) => c.id === "paid-course");
    assert.deepEqual(
      [
        (await price(inIndia)).price_cents,
        (await price(inIndia)).currency,
        (await price(inIndia)).price_country,
      ],
      [29900, "INR", "IN"],
    );
    assert.deepEqual(
      [(await price(inUS)).price_cents, (await price(inUS)).currency, (await price(inUS)).price_country],
      [1999, "USD", "US"],
    );
    const fr = await price(inFrance);
    assert.deepEqual([fr.price_cents, fr.currency, fr.price_country], [49900, "INR", null]);
    const none = await price({});
    assert.deepEqual([none.price_cents, none.price_country], [49900, null]);
  });

  test("the single course page agrees with the list", async () => {
    const r = await publicCourses(inIndia, "paid-course");
    assert.equal(r.status, 200);
    assert.deepEqual([r.body.price_cents, r.body.currency, r.body.price_country], [29900, "INR", "IN"]);
  });

  test("a course that is free by default can have a price in one country only", async () => {
    const find = async (geo) =>
      (await publicCourses(geo)).body.find((c) => c.id === "free-course").price_cents;
    assert.equal(await find(inIndia), 9900);
    assert.equal(await find(inUS), 0);
  });

  test("a visitor never receives the prices of other countries", async () => {
    const r = await publicCourses(inFrance);
    assert.deepEqual(
      r.body.map((c) => [c.id, c.price_cents]).sort(),
      [
        ["free-course", 0],
        ["paid-course", 49900],
      ],
      "only the default prices",
    );
    assert.ok(!/country_prices|countryPrices/.test(r.text));
  });

  test("the answer is private to the visitor's browser, so Cloudflare's cache cannot show one country's price to all", async () => {
    for (const geo of [inIndia, {}]) {
      const r = await publicCourses(geo);
      assert.match(r.headers.get("cache-control"), /private/);
      assert.doesNotMatch(r.headers.get("cache-control"), /public/);
    }
    assert.match((await publicCourses(inIndia, "paid-course")).headers.get("cache-control"), /private/);
  });

  test("the dashboard shows the country price too", async () => {
    const u = person();
    const get = async (geo) =>
      (await account(u, "status", {}, geo)).body.courses.find((c) => c.id === "paid-course");
    assert.deepEqual([(await get(inIndia)).priceCents, (await get(inIndia)).currency], [29900, "INR"]);
    assert.deepEqual([(await get(inUS)).priceCents, (await get(inUS)).currency], [1999, "USD"]);
    assert.deepEqual([(await get(inFrance)).priceCents, (await get(inFrance)).currency], [49900, "INR"]);
  });

  test("if the country prices cannot be read, screens show the default price instead of breaking", async () => {
    d1.sqlite.exec("DROP TABLE course_prices");
    const r = await publicCourses(inIndia);
    assert.equal(r.status, 200);
    assert.equal(r.body.find((c) => c.id === "paid-course").price_cents, 49900);
    const u = person();
    const s = await account(u, "status", {}, inIndia);
    assert.equal(s.status, 200);
    assert.equal(s.body.courses.find((c) => c.id === "paid-course").priceCents, 49900);
  });
});

// =========================================================================================================
describe("the price a visitor PAYS", () => {
  test("each country is charged its own price, and the order remembers the country", async () => {
    const u = person();
    const inr = await account(u, "create_order", { course: "paid-course" }, inIndia);
    assert.deepEqual([inr.body.amount, inr.body.currency], [29900, "INR"]);
    const usd = await account(u, "create_order", { course: "paid-course" }, inUS);
    assert.deepEqual([usd.body.amount, usd.body.currency], [1999, "USD"]);
    const fr = await account(u, "create_order", { course: "paid-course" }, inFrance);
    assert.deepEqual([fr.body.amount, fr.body.currency], [49900, "INR"]);
    const unknown = await account(u, "create_order", { course: "paid-course" }, {});
    assert.deepEqual([unknown.body.amount, unknown.body.currency], [49900, "INR"]);
    // What was sent to Razorpay is exactly what the server decided.
    assert.deepEqual(
      rzpCalls.map((c) => [c.amount, c.currency]),
      [
        [29900, "INR"],
        [1999, "USD"],
        [49900, "INR"],
        [49900, "INR"],
      ],
    );
    const saved = rows("SELECT amount, currency, country FROM orders ORDER BY created_at, rowid").map(
      (o) => ({ ...o }),
    );
    assert.deepEqual(saved, [
      { amount: 29900, currency: "INR", country: "IN" },
      { amount: 1999, currency: "USD", country: "US" },
      { amount: 49900, currency: "INR", country: "FR" }, // no special price: default price, country still recorded
      { amount: 49900, currency: "INR", country: null }, // country unknown
    ]);
  });

  test("SECURITY: the browser cannot pick a cheaper country", async () => {
    const u = person();
    // Located in France, but the request body claims to be in the US, and sends a US price and a US header.
    const r = await account(
      u,
      "create_order",
      { course: "paid-course", country: "US", priceCents: 1999, amount: 1999, currency: "usd" },
      { cf: { country: "FR" }, header: "US" },
    );
    assert.equal(r.status, 200);
    assert.deepEqual([r.body.amount, r.body.currency], [49900, "INR"]);
  });

  test("SECURITY: a forged cf-ipcountry header cannot change the country when Cloudflare gives request.cf", async () => {
    const u = person();
    const r = await account(
      u,
      "create_order",
      { course: "paid-course" },
      { cf: { country: "FR" }, header: "US" },
    );
    assert.equal(r.body.amount, 49900);
  });

  test("the learner can say which price they saw: a different price is refused, nothing is charged", async () => {
    const u = person();
    const stale = await account(
      u,
      "create_order",
      { course: "paid-course", expectedAmount: 49900, expectedCurrency: "INR" },
      inIndia,
    );
    assert.equal(stale.status, 409);
    assert.match(stale.body.error, /price changed/i);
    assert.equal(rzpCalls.length, 0, "no order was made at Razorpay");
    assert.equal(rows("SELECT * FROM orders").length, 0, "no order was saved");
    const ok = await account(
      u,
      "create_order",
      { course: "paid-course", expectedAmount: 29900, expectedCurrency: "inr" },
      inIndia,
    );
    assert.equal(ok.status, 200);
    assert.equal(ok.body.amount, 29900);
  });

  test("a wrong-looking 'expected' value is not a way around anything", async () => {
    const u = person();
    for (const extra of [
      { expectedAmount: "29900", expectedCurrency: "INR" },
      { expectedAmount: 1.5, expectedCurrency: "INR" },
      { expectedAmount: 29900 },
    ]) {
      const r = await account(u, "create_order", { course: "paid-course", ...extra }, inIndia);
      assert.equal(r.status, 200, JSON.stringify(extra));
      assert.equal(r.body.amount, 29900);
    }
  });

  test("a price changed AFTER the order was made does not break paying that order", async () => {
    const u = person();
    const o = (await account(u, "create_order", { course: "paid-course" }, inIndia)).body;
    // An admin raises the price while the learner is in the payment box.
    d1.sqlite.exec(
      "UPDATE course_prices SET price_cents = 39900 WHERE course_id = 'paid-course' AND country = 'IN'",
    );
    rzpPayments.set("pay_Good1234", {
      id: "pay_Good1234",
      order_id: o.orderId,
      status: "captured",
      amount: 29900,
      currency: "INR",
    });
    const v = await verifyPayment(u.id, checkout(o.orderId, "pay_Good1234"));
    assert.equal(v.status, "paid");
    assert.equal(row("SELECT status FROM enrollments WHERE user_id = ?", u.id).status, "active");
  });

  test("a payment for another amount is still refused (the order's own amount is what counts)", async () => {
    const u = person();
    const o = (await account(u, "create_order", { course: "paid-course" }, inIndia)).body;
    rzpPayments.set("pay_Cheap1234", {
      id: "pay_Cheap1234",
      order_id: o.orderId,
      status: "captured",
      amount: 1999,
      currency: "INR",
    });
    await assert.rejects(
      () => verifyPayment(u.id, checkout(o.orderId, "pay_Cheap1234")),
      /could not be checked/,
    );
    assert.equal(row("SELECT * FROM enrollments WHERE user_id = ?", u.id), undefined);
  });

  test("free by default, paid in one country: the free door is shut only there", async () => {
    const india = person();
    const indiaTry = await account(india, "enroll", { course: "free-course" }, inIndia);
    assert.equal(indiaTry.status, 402);
    assert.equal(row("SELECT * FROM enrollments WHERE user_id = ?", india.id), undefined);
    const o = await account(india, "create_order", { course: "free-course" }, inIndia);
    assert.deepEqual([o.status, o.body.amount, o.body.currency], [200, 9900, "INR"]);

    const us = person();
    assert.equal((await account(us, "enroll", { course: "free-course" }, inUS)).status, 200);
    assert.equal(row("SELECT source FROM enrollments WHERE user_id = ?", us.id).source, "free");
    // And there is nothing to buy where the course is free.
    const buy = await account(person(), "create_order", { course: "free-course" }, inUS);
    assert.equal(buy.status, 400);
  });

  test("a paid course never opens through the free door, in any country", async () => {
    for (const geo of [inIndia, inUS, inFrance, {}]) {
      const u = person();
      assert.equal((await account(u, "enroll", { course: "paid-course" }, geo)).status, 402);
    }
  });

  test("SECURITY: if the country prices cannot be read, the checkout and the free door both STOP", async () => {
    d1.sqlite.exec("DROP TABLE course_prices");
    const u = person();
    const buy = await account(u, "create_order", { course: "paid-course" }, inIndia);
    assert.equal(buy.status, 503);
    assert.equal(rzpCalls.length, 0, "Razorpay was never asked to take money at a guessed price");
    const free = await account(u, "enroll", { course: "free-course" }, inIndia);
    assert.equal(free.status, 503);
    assert.equal(row("SELECT * FROM enrollments WHERE user_id = ?", u.id), undefined);
    // A visitor with no country needs no country price: the default still works.
    assert.equal((await account(u, "create_order", { course: "paid-course" }, {})).status, 200);
  });

  test("an unpublished course cannot be bought, whatever its price rows say", async () => {
    d1.sqlite.exec(
      "INSERT INTO course_prices (course_id, country, price_cents, currency) VALUES ('draft-course', 'IN', 100, 'inr')",
    );
    const r = await account(person(), "create_order", { course: "draft-course" }, inIndia);
    assert.equal(r.status, 404);
  });

  test("createOrder (called directly) with no country uses the default price", async () => {
    const u = person();
    d1.sqlite.exec(`INSERT INTO users (id, email) VALUES ('${u.id}', '${u.email}')`);
    const o = await createOrder(u, "paid-course");
    assert.deepEqual([o.amount, o.currency], [49900, "INR"]);
  });
});

// =========================================================================================================
describe("the admin sets country prices", () => {
  const set = (a, extra = {}) =>
    account(a, "admin_set_country_price", {
      course: "paid-course",
      country: "DE",
      priceCents: 39900,
      currency: "eur",
      ...extra,
    });

  test("SECURITY: only a confirmed admin email can change or even read prices", async () => {
    const actions = [
      ["admin_orders", {}],
      ["admin_set_price", { course: "paid-course", priceCents: 100, currency: "inr" }],
      ["admin_set_country_price", { course: "paid-course", country: "DE", priceCents: 100, currency: "eur" }],
      ["admin_remove_country_price", { course: "paid-course", country: "IN" }],
    ];
    const stranger = person();
    const unconfirmed = person("boss@example.com", false);
    for (const who of [stranger, unconfirmed])
      for (const [action, extra] of actions) {
        const r = await account(who, action, extra);
        assert.equal(r.status, 403, action);
        assert.deepEqual(r.body, { error: "Not allowed." });
      }
    assert.equal((await account({ token: "forged" }, "admin_orders")).status, 401);
    assert.equal(specialPrice("paid-course", "DE"), undefined);
    assert.equal(specialPrice("paid-course", "IN").price_cents, 29900, "nothing changed");
    assert.equal(row("SELECT price_cents FROM courses WHERE id = 'paid-course'").price_cents, 49900);
    assert.equal(audits().length, 0);
  });

  test("adding a price works, shows to that country at once, and is written to the audit log", async () => {
    const a = admin();
    const r = await set(a);
    assert.deepEqual([r.status, r.body], [200, { ok: true }]);
    assert.deepEqual({ ...specialPrice("paid-course", "DE") }.price_cents, 39900);
    const de = (await publicCourses({ cf: { country: "DE" } })).body.find((c) => c.id === "paid-course");
    assert.deepEqual([de.price_cents, de.currency], [39900, "EUR"]);
    const log = audits();
    assert.equal(log.length, 1);
    assert.equal(log[0].action, "price");
    assert.equal(log[0].admin_email, "boss@example.com");
    assert.equal(log[0].course_id, "paid-course");
    assert.deepEqual(JSON.parse(log[0].detail), {
      country: "DE",
      from: null,
      to: { priceCents: 39900, currency: "eur" },
    });
  });

  test("country and currency are accepted in any letter case", async () => {
    const a = admin();
    assert.equal((await set(a, { country: " de ", currency: "EUR" })).status, 200);
    assert.equal(specialPrice("paid-course", "DE").currency, "eur");
  });

  test("changing an existing country price keeps the old value in the audit log", async () => {
    const a = admin();
    assert.equal((await set(a, { country: "IN", priceCents: 34900, currency: "inr" })).status, 200);
    assert.equal(specialPrice("paid-course", "IN").price_cents, 34900);
    assert.deepEqual(JSON.parse(audits()[0].detail), {
      country: "IN",
      from: { priceCents: 29900, currency: "inr" },
      to: { priceCents: 34900, currency: "inr" },
    });
  });

  test("saving the same price again changes nothing and logs nothing", async () => {
    const a = admin();
    const r = await set(a, { country: "IN", priceCents: 29900, currency: "inr" });
    assert.deepEqual(r.body, { ok: true, unchanged: true });
    assert.equal(audits().length, 0);
  });

  test("SECURITY: every bad input is refused before the database is touched", async () => {
    const a = admin();
    const cases = [
      [{ country: "XX" }, 400, /country/i],
      [{ country: "ZZ" }, 400, /country/i],
      [{ country: "IND" }, 400, /country/i],
      [{ country: "" }, 400, /country/i],
      [{ country: null }, 400, /country/i],
      [{ country: 5 }, 400, /country/i],
      [{ country: ["IN"] }, 400, /country/i],
      [{ country: "IN'; DROP TABLE courses;--" }, 400, /country/i],
      [{ priceCents: 0 }, 400, /cannot be free/i],
      [{ priceCents: 99 }, 400, /lowest/i],
      [{ priceCents: -100 }, 400, /price/i],
      [{ priceCents: 499.5 }, 400, /price/i],
      [{ priceCents: "49900" }, 400, /price/i],
      [{ priceCents: null }, 400, /price/i],
      [{ priceCents: true }, 400, /price/i],
      [{ priceCents: 10000001 }, 400, /price/i],
      [{ priceCents: 1e21 }, 400, /price/i],
      [{ currency: "btc" }, 400, /currency/i],
      [{ currency: "jpy" }, 400, /currency/i],
      [{ currency: "" }, 400, /currency/i],
      [{ currency: null }, 400, /currency/i],
      [{ currency: 5 }, 400, /currency/i],
      [{ currency: "eur'" }, 400, /currency/i],
      [{ course: "no-such" }, 404, /not found/i],
      [{ course: "../etc" }, 400, /course/i],
      [{ course: "" }, 400, /course/i],
      [{ course: undefined }, 400, /course/i],
    ];
    for (const [extra, status, message] of cases) {
      const r = await set(a, extra);
      assert.equal(r.status, status, JSON.stringify(extra));
      assert.match(r.body.error, message, JSON.stringify(extra));
    }
    assert.equal(rows("SELECT * FROM course_prices").length, 3, "no row was added");
    assert.equal(audits().length, 0, "nothing was logged because nothing changed");
  });

  test("the highest and the lowest allowed prices work", async () => {
    const a = admin();
    assert.equal((await set(a, { country: "AE", priceCents: 100, currency: "aed" })).status, 200);
    assert.equal((await set(a, { country: "SG", priceCents: 10000000, currency: "sgd" })).status, 200);
  });

  test("a typo that is five times higher or lower, or a new currency, must be confirmed", async () => {
    const a = admin();
    const typo = await set(a, { country: "IN", priceCents: 299, currency: "inr" }); // 2.99 instead of 299
    assert.equal(typo.status, 409);
    assert.match(typo.body.error, /big price change/i);
    assert.equal(specialPrice("paid-course", "IN").price_cents, 29900, "the typo was not saved");
    assert.equal(audits().length, 0);
    assert.equal(
      (await set(a, { country: "IN", priceCents: 299, currency: "inr", confirm: true })).status,
      200,
    );
    assert.equal(specialPrice("paid-course", "IN").price_cents, 299);
    // Only the real boolean true counts.
    for (const confirm of ["true", 1, "yes"]) {
      const r = await set(a, { country: "US", priceCents: 99900, currency: "usd", confirm });
      assert.equal(r.status, 409, String(confirm));
    }
    // Another currency for an existing row is a big change as well.
    assert.equal((await set(a, { country: "US", priceCents: 1999, currency: "eur" })).status, 409);
  });

  test("a NEW country in another currency is normal and needs no confirmation", async () => {
    const a = admin();
    assert.equal((await set(a, { country: "GB", priceCents: 1499, currency: "gbp" })).status, 200);
  });

  test("the big-change rule", () => {
    const p = (priceCents, currency = "inr") => ({ priceCents, currency });
    assert.equal(isBigChange(null, p(100)), false);
    assert.equal(isBigChange(p(0), p(49900)), false, "from free is on purpose");
    assert.equal(isBigChange(p(49900), p(0)), false, "to free is on purpose");
    assert.equal(isBigChange(p(49900), p(59900)), false);
    assert.equal(isBigChange(p(49900), p(249500)), false, "exactly 5x is allowed");
    assert.equal(isBigChange(p(49900), p(249600)), true);
    assert.equal(isBigChange(p(49900), p(9980)), false, "exactly one fifth is allowed");
    assert.equal(isBigChange(p(49900), p(9979)), true);
    assert.equal(isBigChange(p(49900, "inr"), p(49900, "USD")), true);
  });

  test("removing a price sends that country back to the default price", async () => {
    const a = admin();
    const r = await account(a, "admin_remove_country_price", { course: "paid-course", country: "in" });
    assert.deepEqual([r.status, r.body], [200, { ok: true }]);
    assert.equal(specialPrice("paid-course", "IN"), undefined);
    const india = (await publicCourses(inIndia)).body.find((c) => c.id === "paid-course");
    assert.equal(india.price_cents, 49900);
    assert.deepEqual(JSON.parse(audits()[0].detail), {
      country: "IN",
      from: { priceCents: 29900, currency: "inr" },
      to: null,
    });
    const again = await account(a, "admin_remove_country_price", { course: "paid-course", country: "IN" });
    assert.equal(again.status, 404);
    assert.equal(audits().length, 1);
  });

  test("removing with bad input is refused", async () => {
    const a = admin();
    for (const extra of [{ country: "XX" }, { country: 7 }, { course: "" }]) {
      const r = await account(a, "admin_remove_country_price", {
        course: "paid-course",
        country: "IN",
        ...extra,
      });
      assert.equal(r.status, 400, JSON.stringify(extra));
    }
    assert.equal(specialPrice("paid-course", "IN").price_cents, 29900);
  });

  test("SECURITY: a change that cannot be written to the audit log is undone", async () => {
    const a = admin();
    d1.sqlite.exec(
      "CREATE TRIGGER no_audit BEFORE INSERT ON admin_audit BEGIN SELECT RAISE(ABORT, 'audit is down'); END",
    );
    // New row: rolled back (deleted again).
    const added = await set(a);
    assert.equal(added.status, 500);
    assert.match(added.body.error, /audit log/i);
    assert.equal(specialPrice("paid-course", "DE"), undefined);
    // Changed row: the old price comes back.
    const changed = await set(a, { country: "IN", priceCents: 34900, currency: "inr" });
    assert.equal(changed.status, 500);
    assert.equal(specialPrice("paid-course", "IN").price_cents, 29900);
    // Removed row: it comes back.
    const removed = await account(a, "admin_remove_country_price", { course: "paid-course", country: "US" });
    assert.equal(removed.status, 500);
    assert.deepEqual({ ...specialPrice("paid-course", "US") }.price_cents, 1999);
    assert.equal(audits().length, 0);
  });

  test("the default price: same checks, same confirmation, and it shows to every other country", async () => {
    const a = admin();
    const price = (extra) =>
      account(a, "admin_set_price", { course: "paid-course", priceCents: 59900, currency: "inr", ...extra });
    assert.equal((await price({})).status, 200);
    assert.equal(row("SELECT price_cents FROM courses WHERE id = 'paid-course'").price_cents, 59900);
    const fr = (await publicCourses(inFrance)).body.find((c) => c.id === "paid-course");
    assert.equal(fr.price_cents, 59900);
    assert.equal(
      (await publicCourses(inIndia)).body.find((c) => c.id === "paid-course").price_cents,
      29900,
      "India still has its own",
    );
    assert.equal((await price({ priceCents: 599 })).status, 409, "a 100x typo needs confirmation");
    assert.equal((await price({ priceCents: 599, confirm: true })).status, 200);
    assert.equal((await price({ priceCents: 0 })).status, 200, "making a course free is allowed on purpose");
    for (const bad of [{ priceCents: 50 }, { priceCents: -1 }, { priceCents: "1" }, { currency: "xyz" }]) {
      assert.equal((await price(bad)).status, 400, JSON.stringify(bad));
    }
    assert.equal((await price({ course: "no-such" })).status, 404);
  });

  test("admin_orders lists each course with its country prices and each order with its country", async () => {
    const a = admin();
    const buyer = person();
    const o = (await account(buyer, "create_order", { course: "paid-course" }, inIndia)).body;
    rzpPayments.set("pay_Good1234", {
      id: "pay_Good1234",
      order_id: o.orderId,
      status: "captured",
      amount: 29900,
      currency: "INR",
    });
    await verifyPayment(buyer.id, checkout(o.orderId, "pay_Good1234"));
    const r = await account(a, "admin_orders");
    assert.equal(r.status, 200);
    assert.equal(r.body.countryPricesReady, true);
    const paid = r.body.courses.find((c) => c.id === "paid-course");
    assert.deepEqual(
      paid.countryPrices.map((p) => [p.country, p.priceCents, p.currency]),
      [
        ["IN", 29900, "inr"],
        ["US", 1999, "usd"],
      ],
    );
    assert.deepEqual(r.body.courses.find((c) => c.id === "draft-course").countryPrices, []);
    assert.equal(r.body.orders[0].country, "IN");
    assert.deepEqual(r.body.totals, { INR: 29900 });
  });

  test("the tab still opens when migration 0003 was never applied, and says what to do", async () => {
    d1.sqlite.exec("DROP TABLE course_prices");
    const a = admin();
    const r = await account(a, "admin_orders");
    assert.equal(r.status, 200);
    assert.equal(r.body.countryPricesReady, false);
    assert.deepEqual(r.body.courses[0].countryPrices, []);
    const w = await set(a);
    assert.equal(w.status, 503);
    assert.match(w.body.error, /npm run db:migrate/);
  });

  test("the audit log explains a price change in plain words", async () => {
    const a = admin();
    await set(a, { country: "IN", priceCents: 34900, currency: "inr" });
    await account(a, "admin_set_price", { course: "paid-course", priceCents: 59900, currency: "inr" });
    const r = await account(a, "admin_activity");
    const notes = r.body.audit.map((x) => x.note).sort();
    assert.deepEqual(notes, ["IN: 299.00 INR → 349.00 INR", "default price: 499.00 INR → 599.00 INR"]);
  });
});
