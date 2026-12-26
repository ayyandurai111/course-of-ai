// Payment flow tests: the REAL payments.ts, webhook.ts, db.ts and migrations against real SQLite.
// Only Razorpay's website is faked (global fetch). Run:
//   node --experimental-strip-types --test tests/backend/payments.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { setEnv } from "../../server/env.ts";
import {
  createOrder,
  verifyPayment,
  listMyOrders,
} from "../../server/payments.ts";
import { handleRazorpayWebhook } from "../../server/webhook.ts";

const KEY_SECRET = "key_secret_for_tests";
const HOOK_SECRET = "hook_secret_for_tests";
const sign = (secret, text) =>
  createHmac("sha256", secret).update(text).digest("hex");
const mig = (n) =>
  readFileSync(new URL(`../../migrations/${n}`, import.meta.url), "utf8");

let d1, env, rzpOrders, rzpPayments;
const A = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "a@example.com",
};
const B = {
  id: "22222222-2222-4222-8222-222222222222",
  email: "b@example.com",
};

beforeEach(async () => {
  d1 = createD1();
  d1.sqlite.exec(mig("0001_schema.sql"));
  d1.sqlite.exec(mig("0002_payments.sql"));
  d1.sqlite.exec(mig("0003_country_prices.sql"));
  d1.sqlite.exec(mig("0005_course_duration.sql"));
  d1.sqlite.exec(mig("0006_trial_enrollments.sql"));
  d1.sqlite.exec(mig("0007_lessons_start_at_1.sql"));
  d1.sqlite.exec(mig("0008_drop_exercise.sql"));
  d1.sqlite.exec(mig("0009_lesson_gates.sql"));
  d1.sqlite.exec(mig("0010_question_asked.sql"));
  d1.sqlite.exec(mig("0011_visual_lessons.sql"));
  d1.sqlite.exec(mig("0014_visual_state.sql"));
  d1.sqlite.exec(mig("0012_subscription_plans.sql"));
  d1.sqlite.exec(mig("0015_team_seats.sql"));
  d1.sqlite.exec(mig("0016_team_change_limit.sql"));
  // 0004 (sign-in tables) is not loaded here; plans.ts reads this one column of it.
  d1.sqlite.exec(
    "ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;",
  );
  d1.sqlite.exec(`
    INSERT INTO users (id, email) VALUES ('${A.id}', '${A.email}'), ('${B.id}', '${B.email}');
    INSERT INTO courses (id, title, published) VALUES ('course-a', 'Course A', 1), ('course-b', 'Course B', 1);
    INSERT INTO plans (id, name, price_cents, currency, duration_months, published) VALUES
      ('pro', 'Pro', 49900, 'inr', 3, 1), ('draft-plan', 'Draft', 9900, 'inr', 1, 0);
    INSERT INTO plan_courses (plan_id, course_id) VALUES ('pro', 'course-a'), ('pro', 'course-b'), ('draft-plan', 'course-a');`);
  env = {
    DB: d1,
    RAZORPAY_KEY_ID: "rzp_test_abc",
    RAZORPAY_KEY_SECRET: KEY_SECRET,
    RAZORPAY_WEBHOOK_SECRET: HOOK_SECRET,
  };
  setEnv(env);
  rzpOrders = 0;
  rzpPayments = new Map(); // what Razorpay's API would say about a payment
  globalThis.fetch = async (url, init) => {
    const u = String(url);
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

const sub = (u, plan = "pro") =>
  d1.sqlite
    .prepare("SELECT * FROM subscriptions WHERE user_id = ? AND plan_id = ?")
    .get(u.id, plan);
const order = (id) =>
  d1.sqlite.prepare("SELECT * FROM orders WHERE provider_order_id = ?").get(id);
const checkout = (orderId, payId) => ({
  razorpay_order_id: orderId,
  razorpay_payment_id: payId,
  razorpay_signature: sign(KEY_SECRET, `${orderId}|${payId}`),
});
const captured = (payId, o, extra = {}) =>
  rzpPayments.set(payId, {
    id: payId,
    order_id: o.orderId,
    status: "captured",
    amount: o.amount,
    currency: o.currency,
    ...extra,
  });

async function hook(event, secret = HOOK_SECRET, mutate = (s) => s) {
  const raw = JSON.stringify(event);
  return handleRazorpayWebhook(
    new Request("https://x.test/api/razorpay-webhook", {
      method: "POST",
      headers: { "x-razorpay-signature": sign(secret, raw) },
      body: mutate(raw),
    }),
    env,
  );
}

test("the price comes from the plan table, and the order is saved", async () => {
  const o = await createOrder(A, "pro");
  assert.equal(o.amount, 49900);
  assert.equal(o.currency, "INR");
  assert.equal(order(o.orderId).status, "created");
  assert.equal(
    sub(A),
    undefined,
    "nothing unlocks when an order is only created",
  );
});

test("a plan that is not on sale, or an unknown plan, cannot be bought", async () => {
  await assert.rejects(() => createOrder(A, "draft-plan"), /not available/);
  await assert.rejects(() => createOrder(A, "no-such-plan"), /not available/);
});

test("a changed price is refused instead of charging another amount", async () => {
  await assert.rejects(
    () => createOrder(A, "pro", { expected: { amount: 100, currency: "INR" } }),
    /price changed/,
  );
  assert.ok(
    (
      await createOrder(A, "pro", {
        expected: { amount: 49900, currency: "INR" },
      })
    ).orderId,
  );
});

test("a correct, captured payment starts the subscription, for the plan period", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  const r = await verifyPayment(A.id, checkout(o.orderId, "pay_Good1234"));
  assert.equal(r.status, "paid");
  assert.equal(sub(A).status, "active");
  assert.equal(sub(A).source, "razorpay");
  // 3 months from now, give or take a minute
  const months3 = Date.parse(sub(A).expires_at) - Date.now();
  assert.ok(
    months3 > 85 * 86400e3 && months3 < 93 * 86400e3,
    `expires_at is about 3 months away: ${sub(A).expires_at}`,
  );
  assert.equal(order(o.orderId).status, "paid");
  const mine = await listMyOrders(A.id);
  assert.equal(mine.orders.length, 1);
  assert.match(mine.orders[0].receiptNo, /^CO-[0-9A-F]{8}$/);
  assert.equal(mine.orders[0].title, "Pro plan");
});

test("a forged signature unlocks nothing", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  await assert.rejects(
    () =>
      verifyPayment(A.id, {
        ...checkout(o.orderId, "pay_Good1234"),
        razorpay_signature: sign("wrong", "x").slice(0, 64),
      }),
    /could not be checked/,
  );
  assert.equal(sub(A), undefined);
});

test("another account's payment unlocks nothing", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  await assert.rejects(
    () => verifyPayment(B.id, checkout(o.orderId, "pay_Good1234")),
    /find that order/,
  );
  assert.equal(sub(B), undefined);
});

test("a payment that is not captured, or for another amount, unlocks nothing", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Auth1234", o, { status: "authorized" });
  assert.equal(
    (await verifyPayment(A.id, checkout(o.orderId, "pay_Auth1234"))).status,
    "pending",
  );
  assert.equal(sub(A), undefined);
  captured("pay_Cheap123", o, { amount: 100 });
  await assert.rejects(
    () => verifyPayment(A.id, checkout(o.orderId, "pay_Cheap123")),
    /could not be checked/,
  );
  captured("pay_Other123", { ...o, orderId: "order_SomethingElse1" });
  await assert.rejects(
    () => verifyPayment(A.id, checkout(o.orderId, "pay_Other123")),
    /could not be checked/,
  );
  assert.equal(sub(A), undefined);
});

test("the webhook opens the plan (browser closed early)", async () => {
  const o = await createOrder(A, "pro");
  const ev = {
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_Hook12345",
          order_id: o.orderId,
          status: "captured",
          amount: o.amount,
          currency: "INR",
        },
      },
    },
  };
  assert.equal((await hook(ev)).status, 200);
  assert.equal(sub(A).status, "active");
});

test("webhook: bad signature, edited body or wrong amount do nothing", async () => {
  const o = await createOrder(A, "pro");
  const ev = {
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_Hook12345",
          order_id: o.orderId,
          status: "captured",
          amount: o.amount,
          currency: "INR",
        },
      },
    },
  };
  assert.equal((await hook(ev, "wrong secret")).status, 400);
  assert.equal(
    (await hook(ev, HOOK_SECRET, (s) => s.replace("49900", "100"))).status,
    400,
  );
  const cheap = structuredClone(ev);
  cheap.payload.payment.entity.amount = 100;
  assert.equal((await hook(cheap)).status, 200); // answered so Razorpay stops retrying, but ignored
  const partial = structuredClone(ev);
  partial.payload.payment.entity.status = "authorized";
  assert.equal((await hook(partial)).status, 200);
  assert.equal(sub(A), undefined);
});

test("a refunded payment closes the plan and a replay cannot reopen it", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  await verifyPayment(A.id, checkout(o.orderId, "pay_Good1234"));
  const refund = {
    event: "refund.processed",
    payload: {
      refund: {
        entity: {
          id: "rfnd_Abc12345",
          payment_id: "pay_Good1234",
          amount: 49900,
        },
      },
    },
  };
  assert.equal((await hook(refund)).status, 200);
  assert.equal(sub(A).status, "revoked");
  assert.equal(order(o.orderId).status, "refunded");
  // the same payment is replayed through the browser route and through the webhook
  await assert.rejects(
    () => verifyPayment(A.id, checkout(o.orderId, "pay_Good1234")),
    /refunded/,
  );
  await hook({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_Good1234",
          order_id: o.orderId,
          status: "captured",
          amount: o.amount,
          currency: "INR",
        },
      },
    },
  });
  assert.equal(sub(A).status, "revoked");
  // a revoked learner cannot start a new checkout by themselves
  await assert.rejects(() => createOrder(A, "pro"), /turned off/);
});

test("a part refund keeps the plan open", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  await verifyPayment(A.id, checkout(o.orderId, "pay_Good1234"));
  await hook({
    event: "refund.processed",
    payload: {
      refund: {
        entity: {
          id: "rfnd_Abc12345",
          payment_id: "pay_Good1234",
          amount: 1000,
        },
      },
    },
  });
  assert.equal(sub(A).status, "active");
});

test("paying twice for the same order does not make two subscriptions", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  await verifyPayment(A.id, checkout(o.orderId, "pay_Good1234"));
  await verifyPayment(A.id, checkout(o.orderId, "pay_Good1234"));
  assert.equal(
    d1.sqlite.prepare("SELECT COUNT(*) AS n FROM subscriptions").get().n,
    1,
  );
  await assert.rejects(() => createOrder(A, "pro"), /already subscribed/);
});

test("without Razorpay keys, nothing can be bought", async () => {
  setEnv({ DB: d1 });
  await assert.rejects(() => createOrder(A, "pro"), /not switched on/);
});

// ---- Security regressions (found in the audit of 30 Oct 2026) ----------------------------------------------

test("SECURITY: an admin-revoked learner cannot switch access back on by replaying their own payment", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  await verifyPayment(A.id, checkout(o.orderId, "pay_Good1234"));
  assert.equal(sub(A).status, "active");
  // An admin turns the learner's access off (abuse, chargeback dispute, account sharing...).
  d1.sqlite
    .prepare("UPDATE subscriptions SET status = 'revoked' WHERE user_id = ?")
    .run(A.id);
  // The learner still holds the signed values Razorpay gave their browser. Replaying them must not reopen the plan.
  await assert.rejects(
    () => verifyPayment(A.id, checkout(o.orderId, "pay_Good1234")),
    /turned off|contact support/i,
  );
  assert.equal(sub(A).status, "revoked", "browser replay");
  // Razorpay also retries webhooks. A replayed (validly signed) capture event must not reopen it either.
  await hook({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_Good1234",
          order_id: o.orderId,
          status: "captured",
          amount: o.amount,
          currency: "INR",
        },
      },
    },
  });
  assert.equal(sub(A).status, "revoked", "webhook replay");
});

test("SECURITY: an order made before a revoke cannot reopen the plan when it is paid later", async () => {
  const o = await createOrder(A, "pro"); // checkout started while the learner was in good standing
  d1.sqlite
    .prepare(
      "INSERT INTO subscriptions (user_id, plan_id, status, source, expires_at) VALUES (?, 'pro', 'revoked', 'manual', '2099-01-01T00:00:00.000Z')",
    )
    .run(A.id);
  captured("pay_Late12345", o);
  await assert.rejects(
    () => verifyPayment(A.id, checkout(o.orderId, "pay_Late12345")),
    /turned off|contact support/i,
  );
  assert.equal(sub(A).status, "revoked");
  assert.equal(
    order(o.orderId).status,
    "paid",
    "the money is recorded so an admin can refund or restore",
  );
});

test("SECURITY: refunds that add up to the full price close the plan", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  await verifyPayment(A.id, checkout(o.orderId, "pay_Good1234"));
  const part = (amount, total) => ({
    event: "refund.processed",
    payload: {
      payment: { entity: { id: "pay_Good1234", amount_refunded: total } },
      refund: {
        entity: { id: "rfnd_Abc12345", payment_id: "pay_Good1234", amount },
      },
    },
  });
  await hook(part(20000, 20000));
  assert.equal(sub(A).status, "active", "a part refund keeps access");
  await hook(part(29900, 49900)); // the second part refund brings the total refunded to the full price
  assert.equal(sub(A).status, "revoked");
  assert.equal(order(o.orderId).status, "refunded");
});

test("SECURITY: one learner cannot pile up unpaid orders without limit", async () => {
  let blocked = false;
  for (let i = 0; i < 40 && !blocked; i++) {
    try {
      await createOrder(A, "pro");
    } catch (e) {
      blocked = /too many|wait/i.test(String(e.message)) && e.status === 429;
    }
  }
  assert.ok(blocked, "a 429 arrives before 40 unpaid orders");
  assert.ok(d1.sqlite.prepare("SELECT COUNT(*) AS n FROM orders").get().n < 40);
  // another learner is not affected
  assert.ok((await createOrder(B, "pro")).orderId);
});

test("SECURITY: part refunds still close the plan when the webhook has no running total", async () => {
  const o = await createOrder(A, "pro");
  captured("pay_Good1234", o);
  await verifyPayment(A.id, checkout(o.orderId, "pay_Good1234"));
  const refund = (amount) => ({
    event: "refund.processed",
    payload: {
      refund: {
        entity: { id: "rfnd_Abc12345", payment_id: "pay_Good1234", amount },
      },
    },
  });
  captured("pay_Good1234", o, { amount_refunded: 20000 });
  await hook(refund(20000));
  assert.equal(sub(A).status, "active", "a part refund keeps access");
  captured("pay_Good1234", o, { amount_refunded: 49900 }); // Razorpay now says the whole price is back
  await hook(refund(29900));
  assert.equal(sub(A).status, "revoked");
  assert.equal(order(o.orderId).status, "refunded");
});

// ---- Renewal --------------------------------------------------------------------------------------------

const pay = async (u, id) => {
  const o = await createOrder(u, "pro");
  captured(id, o);
  await verifyPayment(u.id, checkout(o.orderId, id));
  return o;
};

test("an ended subscription can be renewed by a new payment, and a replay of the old one cannot renew it again", async () => {
  const first = await pay(A, "pay_First12345");
  // time passes: the period ended yesterday
  const ended = new Date(Date.now() - 86400e3).toISOString();
  d1.sqlite
    .prepare("UPDATE subscriptions SET expires_at = ? WHERE user_id = ?")
    .run(ended, A.id);
  // the old order is replayed (browser and webhook): it was paid BEFORE the period ended, so it gives nothing
  d1.sqlite
    .prepare("UPDATE orders SET paid_at = ? WHERE provider_order_id = ?")
    .run(new Date(Date.now() - 100 * 86400e3).toISOString(), first.orderId);
  await verifyPayment(A.id, checkout(first.orderId, "pay_First12345"));
  assert.equal(sub(A).expires_at, ended, "a replay does not renew");
  // a new payment renews
  await pay(A, "pay_Second1234");
  assert.ok(Date.parse(sub(A).expires_at) > Date.now() + 80 * 86400e3);
  assert.equal(sub(A).payment_id, "pay_Second1234");
  assert.equal(
    d1.sqlite.prepare("SELECT COUNT(*) AS n FROM subscriptions").get().n,
    1,
    "a renewal never adds a row",
  );
});

test("a subscription that has not ended yet blocks a second payment", async () => {
  await pay(A, "pay_First12345");
  await assert.rejects(() => createOrder(A, "pro"), /already subscribed/);
});

test("a full refund closes the plan, and the old single-course orders still list", async () => {
  const o = await pay(A, "pay_First12345");
  d1.sqlite
    .prepare(
      "INSERT INTO orders (user_id, course_id, amount, currency, status, provider_order_id) VALUES (?, 'course-a', 29900, 'inr', 'paid', 'order_OldCourse123')",
    )
    .run(A.id);
  await hook({
    event: "refund.processed",
    payload: {
      refund: {
        entity: {
          id: "rfnd_Abc12345",
          payment_id: "pay_First12345",
          amount: 49900,
        },
      },
    },
  });
  assert.equal(sub(A).status, "revoked");
  assert.equal(order(o.orderId).status, "refunded");
  const mine = await listMyOrders(A.id);
  assert.deepEqual(mine.orders.map((x) => x.title).sort(), [
    "Course A",
    "Pro plan",
  ]);
});
