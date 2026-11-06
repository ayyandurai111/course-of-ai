// Paid courses with Razorpay. Called by account.ts (learner and admin actions) and webhook.ts.
//
// The safe order of things (docs/SECURITY.md, "Adding a payment gateway"):
//   1. The PRICE always comes from the database (the course's default price, or the special price for the
//      visitor's country: see pricing.ts), never from the browser. The browser may send the price it SAW, but
//      only so the server can refuse when it has changed since.
//   2. A course unlocks only on the server, after a verified signature AND Razorpay's own API says the
//      payment is captured, for this order, for this amount.
//   3. A refunded order never switches itself back on.
import { db } from "./db.ts";
import { expiryFor, isExpired } from "./dates.ts";
import { type Env, getEnv } from "./env.ts";
import { PriceLookupError, countryOverrides, priceOf } from "./pricing.ts";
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
    throw new PayError(503, "Payments are not switched on yet. Please try again later.");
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
  throw new PayError(503, "Payments are not ready yet. Please try again in a little while.");
}

export const paymentsEnabled = (env: Env = getEnv()) =>
  Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

type OrderRow = {
  id: string;
  user_id: string;
  course_id: string;
  amount: number;
  currency: string;
  status: "created" | "paid" | "refunded";
  provider_order_id: string;
  payment_id: string | null;
};

// ---- 1. Start a checkout ---------------------------------------------------------------------------
// `country` is decided by the server from Cloudflare (countries.ts), never read from the request body.
// `expected` is the price the learner saw on the page. If an admin changed the price since, the checkout is
// refused (409) instead of charging a different amount than the one on screen.
export async function createOrder(
  user: { id: string; email?: string },
  courseId: string,
  opts: { country?: string; expected?: { amount: number; currency: string } } = {},
) {
  const keys = keysOf();
  const country = opts.country ?? "";
  const { data: course } = await db
    .from("courses")
    .select("id, title, price_cents, currency, published")
    .eq("id", courseId)
    .maybeSingle();
  if (!course || !course.published) throw new PayError(404, "That course is not available.");
  // Money is involved: if the country prices cannot be read, stop. Never fall back to a guess.
  let price;
  try {
    price = priceOf(course, country, await countryOverrides(country));
  } catch (e) {
    if (e instanceof PriceLookupError) dbFail("reading the course price", e);
    throw e;
  }
  if (!(price.priceCents > 0)) throw new PayError(400, "This course is free. You can enroll without paying.");
  if (
    opts.expected &&
    (opts.expected.amount !== price.priceCents ||
      String(opts.expected.currency).toUpperCase() !== price.currency)
  )
    throw new PayError(409, "The price changed. Please check the new price on the page, then try again.");

  const { data: existing, error: existingError } = await db
    .from("enrollments")
    .select("status, expires_at")
    .eq("user_id", user.id)
    .eq("course_id", courseId)
    .maybeSingle();
  // If this cannot be read, do not take money: the learner may already own the course.
  if (existingError) dbFail("reading enrollments", existingError);
  // An active enrollment whose time has run out does not block a new purchase: that is how a learner renews.
  if (existing?.status === "active" && !isExpired(existing.expires_at))
    throw new PayError(409, "You already have this course.");
  if (existing?.status === "revoked")
    throw new PayError(403, "Your access to this course was turned off. Please contact support.");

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
    (open ?? []).filter((o: { created_at: string }) => Date.parse(o.created_at) > since).length >=
    MAX_UNPAID_PER_HOUR
  )
    throw new PayError(429, "Too many unfinished payments. Please wait a while, then try again.");

  const currency = price.currency;
  const receipt = `co_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
  let made: { id: string; amount: number; currency: string };
  try {
    made = await createRzpOrder(keys, {
      amount: price.priceCents,
      currency,
      receipt,
      notes: { user_id: user.id, course_id: courseId, ...(country ? { country } : {}) },
    });
  } catch (e) {
    console.error("could not create the Razorpay order", e);
    throw new PayError(502, "Could not start the payment. Please try again.");
  }
  // Never trust the reply blindly: it must be the amount and currency we asked for.
  if (
    made.amount !== price.priceCents ||
    String(made.currency).toUpperCase() !== currency ||
    !RZP_ID.test(made.id)
  )
    throw new PayError(502, "Could not start the payment. Please try again.");

  const { error } = await db.from("orders").insert({
    user_id: user.id,
    course_id: courseId,
    amount: price.priceCents,
    currency,
    provider_order_id: made.id,
    country: country || null,
  });
  if (error) dbFail("saving the new order", error);
  return {
    keyId: keys.keyId,
    orderId: made.id,
    amount: price.priceCents,
    currency,
    courseTitle: course.title as string,
    email: user.email ?? "",
  };
}

// ---- 2. Turn a paid order into an enrollment ---------------------------------------------------------
// Used by both the browser check below and the webhook, so the rules live in one place.
// Returns "paid" (access is on), "refunded" (this order was refunded: stays off), "revoked" (an admin turned
// this learner's access off: stays off) or "unknown".
//
// A payment can only ever SWITCH ON a course the learner has no enrollment in. It never touches a revoked one:
// the learner holds the signed checkout values and Razorpay retries webhooks, so both can be replayed at will,
// and a replay must not undo an admin's decision. An admin who wants the learner back uses "restore".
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
  if (o.status === "paid" && o.payment_id && o.payment_id !== paymentId) return "paid"; // another payment already won

  if (o.status === "created") {
    const { error } = await db
      .from("orders")
      .update({ status: "paid", payment_id: paymentId, paid_at: new Date().toISOString() })
      .eq("provider_order_id", providerOrderId)
      .eq("status", "created");
    if (error) throw error;
  }

  const { data: course } = await db.from("courses").select("duration_months").eq("id", o.course_id).maybeSingle();
  // The end date is fixed now, from the course's duration at the moment of payment.
  const expiresAt = expiryFor(course?.duration_months);

  const { data: enrollment } = await db
    .from("enrollments")
    .select("status, payment_id, expires_at")
    .eq("user_id", o.user_id)
    .eq("course_id", o.course_id)
    .maybeSingle();
  if (enrollment?.status === "revoked") return "revoked"; // the money stays recorded in orders for an admin to act on
  if (enrollment?.status === "active") {
    if (!isExpired(enrollment.expires_at)) return "paid"; // already has it (a replay, or the webhook came first)
    // Renewal: the old period is over, so this payment starts a new one. The WHERE keeps a replay or a webhook
    // arriving together with the browser from renewing twice: only the first sees the row still expired.
    const { error } = await db
      .from("enrollments")
      .update({ expires_at: expiresAt, source: "razorpay", payment_id: paymentId })
      .eq("user_id", o.user_id)
      .eq("course_id", o.course_id)
      .eq("status", "active")
      .eq("expires_at", enrollment.expires_at);
    if (error) throw error;
    return "paid";
  }
  const { error } = await db.from("enrollments").insert({
    user_id: o.user_id,
    course_id: o.course_id,
    status: "active",
    source: "razorpay",
    payment_id: paymentId,
    expires_at: expiresAt,
  });
  if (error) {
    // Two requests (browser and webhook) can arrive together. If the other one won, that is fine.
    const { data: again } = await db
      .from("enrollments")
      .select("status")
      .eq("user_id", o.user_id)
      .eq("course_id", o.course_id)
      .maybeSingle();
    if (again?.status === "active") return "paid";
    if (again?.status === "revoked") return "revoked";
    throw error;
  }
  return "paid";
}

// ---- 3. The browser says "I paid": check it all again here -------------------------------------------
export async function verifyPayment(userId: string, body: Record<string, unknown>) {
  const keys = keysOf();
  const orderId = String(body.razorpay_order_id ?? "");
  const paymentId = String(body.razorpay_payment_id ?? "");
  const signature = String(body.razorpay_signature ?? "");
  if (!RZP_ID.test(orderId) || !RZP_ID.test(paymentId) || !/^[a-f0-9]{64}$/i.test(signature))
    throw new PayError(400, "The payment could not be checked.");
  if (!(await verifyCheckoutSignature(orderId, paymentId, signature, keys.keySecret)))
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
      "Could not confirm the payment yet. If money was taken, your course will open in a few minutes.",
    );
  }
  if (
    payment.order_id !== orderId ||
    payment.amount !== o.amount ||
    String(payment.currency).toUpperCase() !== o.currency
  )
    throw new PayError(400, "The payment could not be checked.");
  if (payment.status !== "captured") return { status: "pending" as const, courseId: o.course_id }; // not final yet: the webhook finishes it

  const result = await completeOrder(orderId, paymentId);
  if (result === "revoked")
    throw new PayError(403, "Your access to this course was turned off. Please contact support.");
  if (result !== "paid") throw new PayError(409, "This payment was refunded, so the course stays closed.");
  return { status: "paid" as const, courseId: o.course_id };
}

// ---- 4. The learner's own payments (the Purchases page) ------------------------------------------------
export async function listMyOrders(userId: string) {
  const [{ data: orders, error }, { data: courses }] = await Promise.all([
    db
      .from("orders")
      .select("id, course_id, amount, currency, status, payment_id, created_at, paid_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200),
    db.from("courses").select("id, title"),
  ]);
  if (error) dbFail("listing purchases", error);
  const title = new Map((courses ?? []).map((c) => [c.id as string, c.title as string]));
  return {
    orders: (orders ?? [])
      .filter((o) => o.status === "paid" || o.status === "refunded")
      .map((o) => ({
        id: o.id as string,
        receiptNo: `CO-${String(o.id).slice(0, 8).toUpperCase()}`,
        courseId: o.course_id as string,
        courseTitle: title.get(o.course_id as string) ?? (o.course_id as string),
        amount: o.amount as number,
        currency: o.currency as string,
        status: o.status as "paid" | "refunded",
        paymentId: o.payment_id as string | null,
        paidAt: (o.paid_at ?? o.created_at) as string,
      })),
  };
}

// ---- 5. Money taken back (called from the webhook) ----------------------------------------------------
export async function refundOrderByPayment(paymentId: string, refundedAmount: number): Promise<void> {
  const { data: order } = await db.from("orders").select("*").eq("payment_id", paymentId).maybeSingle();
  if (!order) return;
  const o = order as OrderRow;
  // The webhook body may not carry the running total. Ask Razorpay directly, so several part refunds that add
  // up to the full price still close the course. If Razorpay cannot be reached, answer an error: it retries.
  if (refundedAmount < o.amount) {
    const keys = paymentsEnabled() ? keysOf() : null;
    if (keys) {
      const p = await fetchRzpPayment(keys, paymentId);
      if (typeof p.amount_refunded === "number" && Number.isFinite(p.amount_refunded))
        refundedAmount = Math.max(refundedAmount, p.amount_refunded);
    }
  }
  if (refundedAmount < o.amount) return; // a part refund keeps access; only a full refund closes the course
  const { error } = await db.from("orders").update({ status: "refunded" }).eq("payment_id", paymentId);
  if (error) throw error;
  const { error: e2 } = await db
    .from("enrollments")
    .update({ status: "revoked" })
    .eq("user_id", o.user_id)
    .eq("course_id", o.course_id)
    .eq("payment_id", paymentId);
  if (e2) throw e2;
}
