// POST /api/razorpay-webhook: Razorpay's payment messages. Add this address in the Razorpay dashboard (docs/PAYMENTS.md).
import { handleRazorpayWebhook } from "../../server/webhook.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleRazorpayWebhook(request, env);
