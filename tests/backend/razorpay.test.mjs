// Tests for the payment signature code (server/razorpay.ts). No network, no database.
//   node --experimental-strip-types --test tests/backend/razorpay.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  hmacHex,
  safeEqual,
  verifyCheckoutSignature,
  verifyWebhookSignature,
  RZP_ID,
} from "../../server/razorpay.ts";

const SECRET = "test_key_secret";
const sign = (secret, text) =>
  createHmac("sha256", secret).update(text).digest("hex");

test("hmacHex matches Node's own HMAC", async () => {
  assert.equal(
    await hmacHex(SECRET, "order_ABC123|pay_XYZ789"),
    sign(SECRET, "order_ABC123|pay_XYZ789"),
  );
});

test("safeEqual", () => {
  assert.equal(safeEqual("abc", "abc"), true);
  assert.equal(safeEqual("abc", "abd"), false);
  assert.equal(safeEqual("abc", "abcd"), false);
  assert.equal(safeEqual("", ""), true);
});

test("a real checkout signature passes", async () => {
  const sig = sign(SECRET, "order_ABC123|pay_XYZ789");
  assert.equal(
    await verifyCheckoutSignature("order_ABC123", "pay_XYZ789", sig, SECRET),
    true,
  );
});

test("a forged checkout signature unlocks nothing", async () => {
  const forged = sign("another_secret", "order_ABC123|pay_XYZ789");
  assert.equal(
    await verifyCheckoutSignature("order_ABC123", "pay_XYZ789", forged, SECRET),
    false,
  );
  assert.equal(
    await verifyCheckoutSignature("order_ABC123", "pay_XYZ789", "", SECRET),
    false,
  );
  assert.equal(
    await verifyCheckoutSignature(
      "order_ABC123",
      "pay_XYZ789",
      sign(SECRET, "x"),
      "",
    ),
    false,
  );
});

test("a signature for another order or payment does not pass", async () => {
  const sig = sign(SECRET, "order_ABC123|pay_XYZ789");
  assert.equal(
    await verifyCheckoutSignature("order_OTHER1", "pay_XYZ789", sig, SECRET),
    false,
  );
  assert.equal(
    await verifyCheckoutSignature("order_ABC123", "pay_OTHER1", sig, SECRET),
    false,
  );
});

test("webhook: the signature covers the exact raw body", async () => {
  const body = JSON.stringify({ event: "payment.captured", payload: {} });
  const sig = sign("whsec", body);
  assert.equal(await verifyWebhookSignature(body, sig, "whsec"), true);
  assert.equal(await verifyWebhookSignature(body + " ", sig, "whsec"), false); // an edited body
  assert.equal(await verifyWebhookSignature(body, sig, "wrong"), false);
  assert.equal(await verifyWebhookSignature(body, "", "whsec"), false);
  assert.equal(await verifyWebhookSignature(body, sig, ""), false);
});

test("Razorpay ids are checked before use", () => {
  assert.ok(RZP_ID.test("order_Abc123XyZ"));
  assert.ok(RZP_ID.test("pay_Abc123XyZ"));
  assert.ok(!RZP_ID.test("order_"));
  assert.ok(!RZP_ID.test("pay_../../x"));
  assert.ok(!RZP_ID.test("order_ABC123; DROP TABLE"));
});
