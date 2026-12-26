// Subscription plans with Razorpay. Called by account.ts (learner and admin actions) and webhook.ts.
//
// The safe order of things (docs/SECURITY.md, "Adding a payment gateway"):
//   1. The PRICE always comes from the database (the plan's price), never from the browser. The browser may send
//      the price it SAW, but only so the server can refuse when it has changed since.
//   2. A plan switches on only on the server, after a verified signature AND Razorpay's own API says the
//      payment is captured, for this order, for this amount.
//   3. A refunded order never switches itself back on.
import { db } from "./db.ts";
import { addMonths, isExpired } from "./dates.ts";
import { type Env, getEnv } from "./env.ts";
import {
  RZP_ID,
  type RzpKeys,
  createRzpOrder,
  fetchRzpPayment,
  verifyCheckoutSignature,
} from "./razorpay.ts";

export class PayError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function keysOf(env: Env = getEnv()): RzpKeys {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET)
    throw new PayError(
      503,
      "Payments are not switched on yet. Please try again later.",
    );
  return { keyId: env.RAZORPAY_KEY_ID, keySecret: env.RAZORPAY_KEY_SECRET };
}

const MAX_UNPAID_PER_HOUR = 10;

// A failed database call on the payment tables. The learner gets a calm message; the real reason goes to the
// logs (`npx wrangler pages deployment tail`). "no such table: orders" means migration 0002 was never applied
// to the live database: run `npm run db:migrate`.
function dbFail(what: string, error: { message: string }): never {
  console.error(
    `payments: ${what} failed: ${error.message}. If this says "no such table", run: npm run db:migrate`,
  );
  throw new PayError(
    503,
    "Payments are not ready yet. Please try again in a little while.",
  );
}

export const paymentsEnabled = (env: Env = getEnv()) =>
  Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

type OrderRow = {
  id: string;
  user_id: string;
  course_id: string | null; // set on the old single-course orders only
  plan_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "paid" | "refunded";
  provider_order_id: string;
  payment_id: string | null;
  paid_at: string | null;
};

// ---- 1. Start a checkout ---------------------------------------------------------------------------
// `expected` is the price the learner saw on the page. If an admin changed the price since, the checkout is
// refused (409) instead of charging a different amount than the one on screen.
export async function createOrder(
  user: { id: string; email?: string },
  planId: string,
  opts: { expected?: { amount: number; currency: string } } = {},
) {
  const keys = keysOf();
  const { data: plan, error: planError } = await db
    .from("plans")
    .select("id, name, price_cents, currency, published")
    .eq("id", planId)
    .maybeSingle();
  // Money is involved: if the plan cannot be read, stop. Never fall back to a guess.
  if (planError) dbFail("reading the plan", planError);
  if (!plan || !plan.published)
    throw new PayError(404, "That plan is not available.");
  const amount = plan.price_cents as number;
  const currency = String(plan.currency).toUpperCase();
  if (!(amount > 0))
    throw new PayError(400, "This plan has no price, so it cannot be bought.");
  if (
    opts.expected &&
    (opts.expected.amount !== amount ||
      String(opts.expected.currency).toUpperCase() !== currency)
  )
    throw new PayError(
      409,
      "The price changed. Please check the new price on the page, then try again.",
    );

  const { data: existing, error: existingError } = await db
    .from("subscriptions")
    .select("status, expires_at")
    .eq("user_id", user.id)
    .eq("plan_id", planId)
    .maybeSingle();
  // If this cannot be read, do not take money: the learner may already be subscribed.
  if (existingError) dbFail("reading subscriptions", existingError);
  // A subscription whose time has run out does not block a new payment: that is how a learner renews.
  if (existing?.status === "active" && !isExpired(existing.expires_at))
    throw new PayError(409, "You are already subscribed to this plan.");
  if (existing?.status === "revoked")
    throw new PayError(
      403,
      "Your access to this plan was turned off. Please contact support.",
    );

  // Every checkout writes a row here and creates an order at Razorpay. Someone who keeps opening checkouts
  // without paying is a script, so unpaid orders are capped per learner (the per-minute limit alone resets).
  const { data: open, error: openError } = await db
    .from("orders")
    .select("created_at")
    .eq("user_id", user.id)
    .eq("status", "created")
    .order("created_at", { ascending: false })
    .limit(MAX_UNPAID_PER_HOUR);
  // Stop here if the orders table cannot be read: otherwise an order would be made at Razorpay and then lost.
  if (openError) dbFail("reading orders", openError);
  const since = Date.now() - 3_600_000;
  if (
    (open ?? []).filter(
      (o: { created_at: string }) => Date.parse(o.created_at) > since,
    ).length >= MAX_UNPAID_PER_HOUR
  )
    throw new PayError(
      429,
      "Too many unfinished payments. Please wait a while, then try again.",
    );

  const receipt = `co_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
  let made: { id: string; amount: number; currency: string };
  try {
    made = await createRzpOrder(keys, {
      amount,
      currency,
      receipt,
      notes: { user_id: user.id, plan_id: planId },
    });
  } catch (e) {
    console.error("could not create the Razorpay order", e);
    throw new PayError(502, "Could not start the payment. Please try again.");
  }
  // Never trust the reply blindly: it must be the amount and currency we asked for.
  if (
    made.amount !== amount ||
    String(made.currency).toUpperCase() !== currency ||
    !RZP_ID.test(made.id)
  )
    throw new PayError(502, "Could not start the payment. Please try again.");

  const { error } = await db.from("orders").insert({
    user_id: user.id,
    plan_id: planId,
    amount,
    currency,
    provider_order_id: made.id,
  });
  if (error) dbFail("saving the new order", error);
  return {
    keyId: keys.keyId,
    orderId: made.id,
    amount,
    currency,
    planName: plan.name as string,
    email: user.email ?? "",
  };
}

// ---- 2. Turn a paid order into a subscription ----------------------------------------------------------
// Used by both the browser check below and the webhook, so the rules live in one place.
// Returns "paid" (access is on), "refunded" (this order was refunded: stays off), "revoked" (an admin turned
// this learner's access off: stays off) or "unknown".
//
// A payment can only ever SWITCH ON a plan the learner has no subscription to, or RENEW one that has ended. It never
// touches a revoked one: the learner holds the signed checkout values and Razorpay retries webhooks, so both can
// be replayed at will, and a replay must not undo an admin's decision. An admin who wants the learner back
// uses a manual grant.
export async function completeOrder(
  providerOrderId: string,
  paymentId: string,
): Promise<"paid" | "refunded" | "revoked" | "unknown"> {
  const { data: order } = await db
    .from("orders")
    .select("*")
    .eq("provider_order_id", providerOrderId)
    .maybeSingle();
  if (!order) return "unknown";
  const o = order as OrderRow;
  if (o.status === "refunded") return "refunded";
  if (o.status === "paid" && o.payment_id && o.payment_id !== paymentId)
    return "paid"; // another payment already won
  // Old orders were for one course and are never applied again (nothing is sold that way any more).
  if (!o.plan_id) return o.status === "paid" ? "paid" : "unknown";

  let paidAt = o.paid_at;
  if (o.status === "created") {
    paidAt = new Date().toISOString();
    const { error } = await db
      .from("orders")
      .update({ status: "paid", payment_id: paymentId, paid_at: paidAt })
      .eq("provider_order_id", providerOrderId)
      .eq("status", "created");
    if (error) throw error;
  }

  const { data: plan } = await db
    .from("plans")
    .select("duration_months")
    .eq("id", o.plan_id)
    .maybeSingle();
  if (!plan) return "unknown"; // the plan was deleted after the order: the money stays recorded for an admin
  // The end date is fixed now, from the plan's period at the moment of payment.
  const payTime = Date.parse(paidAt ?? "") || Date.now();
  const expiresAt = addMonths(payTime, plan.duration_months as number);

  const { data: sub } = await db
    .from("subscriptions")
    .select("status, payment_id, expires_at")
    .eq("user_id", o.user_id)
    .eq("plan_id", o.plan_id)
    .maybeSingle();
  if (sub?.status === "revoked") return "revoked"; // the money stays recorded in orders for an admin to act on
  if (sub?.status === "active") {
    if (!isExpired(sub.expires_at)) return "paid"; // already subscribed (a replay, or the webhook came first)
    // Renewal. Only a payment made AFTER the old period ended may start a new one: an older payment replayed now
    // must not give a free period. The WHERE keeps a replay or a webhook arriving together with the browser from
    // renewing twice: only the first sees the row still expired.
    if (
      sub.payment_id === paymentId ||
      payTime < Date.parse(sub.expires_at as string)
    )
      return "paid";
    const { error } = await db
      .from("subscriptions")
      .update({
        expires_at: expiresAt,
        source: "razorpay",
        payment_id: paymentId,
      })
      .eq("user_id", o.user_id)
      .eq("plan_id", o.plan_id)
      .eq("status", "active")
      .eq("expires_at", sub.expires_at);
    if (error) throw error;
    return "paid";
  }
  const { error } = await db.from("subscriptions").insert({
    user_id: o.user_id,
    plan_id: o.plan_id,
    status: "active",
    source: "razorpay",
    payment_id: paymentId,
    expires_at: expiresAt,
  });
  if (error) {
    // Two requests (browser and webhook) can arrive together. If the other one won, that is fine.
    const { data: again } = await db
      .from("subscriptions")
      .select("status")
      .eq("user_id", o.user_id)
      .eq("plan_id", o.plan_id)
      .maybeSingle();
    if (again?.status === "active") return "paid";
    if (again?.status === "revoked") return "revoked";
    throw error;
  }
  return "paid";
}

// ---- 3. The browser says "I paid": check it all again here -------------------------------------------
export async function verifyPayment(
  userId: string,
  body: Record<string, unknown>,
) {
  const keys = keysOf();
  const orderId = String(body.razorpay_order_id ?? "");
  const paymentId = String(body.razorpay_payment_id ?? "");
  const signature = String(body.razorpay_signature ?? "");
  if (
    !RZP_ID.test(orderId) ||
    !RZP_ID.test(paymentId) ||
    !/^[a-f0-9]{64}$/i.test(signature)
  )
    throw new PayError(400, "The payment could not be checked.");
  if (
    !(await verifyCheckoutSignature(
      orderId,
      paymentId,
      signature,
      keys.keySecret,
    ))
  )
    throw new PayError(400, "The payment could not be checked.");

  const { data: order } = await db
    .from("orders")
    .select("*")
    .eq("provider_order_id", orderId)
    .eq("user_id", userId) // another learner's order can never unlock this account
    .maybeSingle();
  if (!order) throw new PayError(404, "We could not find that order.");
  const o = order as OrderRow;

  let payment;
  try {
    payment = await fetchRzpPayment(keys, paymentId);
  } catch (e) {
    console.error("could not read the payment from Razorpay", e);
    throw new PayError(
      502,
      "Could not confirm the payment yet. If money was taken, your plan will open in a few minutes.",
    );
  }
  if (
    payment.order_id !== orderId ||
    payment.amount !== o.amount ||
    String(payment.currency).toUpperCase() !== o.currency
  )
    throw new PayError(400, "The payment could not be checked.");
  if (payment.status !== "captured")
    return { status: "pending" as const, planId: o.plan_id ?? "" }; // not final yet: the webhook finishes it

  const result = await completeOrder(orderId, paymentId);
  if (result === "revoked")
    throw new PayError(
      403,
      "Your access to this plan was turned off. Please contact support.",
    );
  if (result !== "paid")
    throw new PayError(
      409,
      "This payment was refunded, so the plan stays closed.",
    );
  return { status: "paid" as const, planId: o.plan_id ?? "" };
}

// ---- 4. The learner's own payments (the Purchases page) ------------------------------------------------
export async function listMyOrders(userId: string) {
  const [{ data: orders, error }, { data: courses }, { data: plans }] =
    await Promise.all([
      db
        .from("orders")
        .select(
          "id, course_id, plan_id, amount, currency, status, payment_id, created_at, paid_at",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(200),
      db.from("courses").select("id, title"),
      db.from("plans").select("id, name"),
    ]);
  if (error) dbFail("listing purchases", error);
  const courseTitle = new Map(
    (courses ?? []).map((c) => [c.id as string, c.title as string]),
  );
  const planName = new Map(
    (plans ?? []).map((p) => [p.id as string, p.name as string]),
  );
  return {
    orders: (orders ?? [])
      .filter((o) => o.status === "paid" || o.status === "refunded")
      .map((o) => ({
        id: o.id as string,
        receiptNo: `CO-${String(o.id).slice(0, 8).toUpperCase()}`,
        // What was bought: a plan, or (older orders) a single course.
        title: o.plan_id
          ? `${planName.get(o.plan_id as string) ?? (o.plan_id as string)} plan`
          : (courseTitle.get(o.course_id as string) ?? (o.course_id as string)),
        amount: o.amount as number,
        currency: o.currency as string,
        status: o.status as "paid" | "refunded",
        paymentId: o.payment_id as string | null,
        paidAt: (o.paid_at ?? o.created_at) as string,
      })),
  };
}

// ---- 5. Money taken back (called from the webhook) ----------------------------------------------------
export async function refundOrderByPayment(
  paymentId: string,
  refundedAmount: number,
): Promise<void> {
  const { data: order } = await db
    .from("orders")
    .select("*")
    .eq("payment_id", paymentId)
    .maybeSingle();
  if (!order) return;
  const o = order as OrderRow;
  // The webhook body may not carry the running total. Ask Razorpay directly, so several part refunds that add
  // up to the full price still close the plan. If Razorpay cannot be reached, answer an error: it retries.
  if (refundedAmount < o.amount) {
    const keys = paymentsEnabled() ? keysOf() : null;
    if (keys) {
      const p = await fetchRzpPayment(keys, paymentId);
      if (
        typeof p.amount_refunded === "number" &&
        Number.isFinite(p.amount_refunded)
      )
        refundedAmount = Math.max(refundedAmount, p.amount_refunded);
    }
  }
  if (refundedAmount < o.amount) return; // a part refund keeps access; only a full refund closes the plan
  const { error } = await db
    .from("orders")
    .update({ status: "refunded" })
    .eq("payment_id", paymentId);
  if (error) throw error;
  if (o.plan_id) {
    const { error: e2 } = await db
      .from("subscriptions")
      .update({ status: "revoked" })
      .eq("user_id", o.user_id)
      .eq("plan_id", o.plan_id)
      .eq("payment_id", paymentId);
    if (e2) throw e2;
  }
  if (o.course_id) {
    // An older single-course order: its enrollment closes the same way it always did.
    const { error: e3 } = await db
      .from("enrollments")
      .update({ status: "revoked" })
      .eq("user_id", o.user_id)
      .eq("course_id", o.course_id)
      .eq("payment_id", paymentId);
    if (e3) throw e3;
  }
}
