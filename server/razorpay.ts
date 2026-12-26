// Razorpay helpers. Pure code with no database: signatures and the two API calls we need.
// Rules (see docs/SECURITY.md): check every signature on the RAW text, compare in constant time, and
// never trust an amount or a "success" that came from the browser.

const enc = new TextEncoder();

export async function hmacHex(
  secret: string,
  message: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, enc.encode(message)),
  );
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Compares two strings without stopping at the first difference.
export function safeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++)
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

// What Razorpay Checkout hands the browser after a payment: order_id + "|" + payment_id, signed with the key secret.
export async function verifyCheckoutSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string,
): Promise<boolean> {
  if (!orderId || !paymentId || !signature || !keySecret) return false;
  return safeEqual(
    await hmacHex(keySecret, `${orderId}|${paymentId}`),
    signature.toLowerCase(),
  );
}

// What Razorpay sends to our webhook: the raw body, signed with the webhook secret.
export async function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string,
): Promise<boolean> {
  if (!signature || !webhookSecret) return false;
  return safeEqual(
    await hmacHex(webhookSecret, rawBody),
    signature.toLowerCase(),
  );
}

// Razorpay ids look like order_Abc123 and pay_Abc123.
export const RZP_ID = /^(order|pay|rfnd)_[A-Za-z0-9]{6,40}$/;

export type RzpKeys = { keyId: string; keySecret: string };

async function rzp<T>(
  keys: RzpKeys,
  path: string,
  init: { method: "GET" | "POST"; body?: unknown },
): Promise<T> {
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: init.method,
    headers: {
      Authorization: `Basic ${btoa(`${keys.keyId}:${keys.keySecret}`)}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(10_000), // a stuck gateway must not hold a request open for ever
  });
  if (!response.ok)
    throw new Error(
      `Razorpay answered ${response.status} for ${init.method} ${path}`,
    );
  return (await response.json()) as T;
}

export type RzpPayment = {
  id: string;
  order_id: string | null;
  status: string; // created | authorized | captured | refunded | failed
  amount: number;
  amount_refunded?: number;
  currency: string;
};

export const createRzpOrder = (
  keys: RzpKeys,
  order: {
    amount: number;
    currency: string;
    receipt: string;
    notes: Record<string, string>;
  },
) =>
  rzp<{ id: string; amount: number; currency: string }>(keys, "/orders", {
    method: "POST",
    body: order,
  });

export const fetchRzpPayment = (keys: RzpKeys, paymentId: string) =>
  rzp<RzpPayment>(keys, `/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
  });
