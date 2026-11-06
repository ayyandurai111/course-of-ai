# Pre-launch checklist

1. Razorpay: put the `rzp_live_` Key ID in `wrangler.toml`; set `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `ADMIN_EMAILS` with `npx wrangler pages secret put <NAME>`.
2. Set `VITE_SITE_URL` to your real domain in the Cloudflare build settings.
3. Cloudflare WAF: add rate-limit rules for `/api/account`, `/mcp` and `/api/razorpay-webhook`.
4. Supabase dashboard: email sign-up off; redirect URLs and Site URL list only your domain.
5. Razorpay dashboard: webhook events `payment.captured` and `refund.processed`; auto-capture on.
6. Run `npm run db:migrate` against the live database.
7. Run `npm run build:check` and `npm test` once more.

## Known limits (accepted, not bugs)

- Lessons open in order, but that is teaching order, not a lock: a paying learner can mark a lesson done and read the next one. The 120 calls per minute limit slows bulk copying; the Cloudflare rate rule in step 3 makes it a hard limit.
- The in-code rate limits live in the memory of each running Worker, so they are a soft brake. Step 3 gives the hard one.
- The unpaid-order cap (10 per hour) can be passed by many requests sent at the very same moment. This only creates unpaid Razorpay orders, never access.
