// POST /api/razorpay-webhook: Razorpay tells us a payment was captured or refunded.
// Nothing is read before the signature of the RAW body is checked.
import { type Env, setEnv } from "./env.ts";
import { completeOrder, refundOrderByPayment } from "./payments.ts";
import { db } from "./db.ts";
import { RZP_ID, verifyWebhookSignature } from "./razorpay.ts";
import { API_HEADERS, readBodyLimited } from "./http.ts";

const MAX_BYTES = 100_000;

type Entity = {
  id?: string;
  order_id?: string;
  payment_id?: string;
  amount?: number;
  amount_refunded?: number;
  currency?: string;
  status?: string;
};
type Payload = {
  event?: string;
  payload?: Record<string, { entity?: Entity } | undefined>;
};

export async function handleRazorpayWebhook(
  req: Request,
  env: Env,
): Promise<Response> {
  setEnv(env);
  const reply = (status: number, text = "") =>
    new Response(text, {
      status,
      headers: { ...API_HEADERS, "Content-Type": "text/plain; charset=utf-8" },
    });
  if (req.method !== "POST") return reply(405, "Use POST.");
  if (!env.RAZORPAY_WEBHOOK_SECRET) return reply(503, "Webhook is not set up.");
  const raw = await readBodyLimited(req, MAX_BYTES);
  if (raw === null) return reply(413);
  const ok = await verifyWebhookSignature(
    raw,
    req.headers.get("x-razorpay-signature") ?? "",
    env.RAZORPAY_WEBHOOK_SECRET,
  );
  if (!ok) return reply(400, "Bad signature.");

  let event: Payload;
  try {
    event = JSON.parse(raw) as Payload;
  } catch {
    return reply(400, "Bad body.");
  }

  try {
    const type = event.event;
    if (type === "payment.captured" || type === "order.paid") {
      const p = event.payload?.payment?.entity;
      // Only a fully captured payment for an order id we know counts. Anything else: answer 200 so Razorpay stops retrying.
      if (
        !p ||
        p.status !== "captured" ||
        !p.id ||
        !p.order_id ||
        !RZP_ID.test(p.id) ||
        !RZP_ID.test(p.order_id)
      )
        return reply(200, "Ignored.");
      const { data: order } = await db
        .from("orders")
        .select("amount, currency")
        .eq("provider_order_id", p.order_id)
        .maybeSingle();
      if (!order) return reply(200, "Unknown order.");
      if (
        p.amount !== order.amount ||
        String(p.currency).toUpperCase() !== order.currency
      )
        return reply(200, "Amount does not match.");
      await completeOrder(p.order_id, p.id);
      return reply(200, "OK");
    }
    if (type === "refund.processed") {
      const r = event.payload?.refund?.entity;
      if (
        !r?.payment_id ||
        !RZP_ID.test(r.payment_id) ||
        typeof r.amount !== "number"
      )
        return reply(200, "Ignored.");
      // Refunds can arrive in parts. Razorpay also sends the payment with its running total, so a full price
      // paid back in two parts still closes the course. (The body is signed, so the number can be trusted.)
      const total = event.payload?.payment?.entity?.amount_refunded;
      const refunded = Math.max(
        r.amount,
        typeof total === "number" && Number.isFinite(total) ? total : 0,
      );
      await refundOrderByPayment(r.payment_id, refunded);
      return reply(200, "OK");
    }
    return reply(200, "Ignored.");
  } catch (e) {
    console.error("razorpay webhook failed", e);
    return reply(500, "Try again."); // Razorpay retries on a 5xx
  }
}
