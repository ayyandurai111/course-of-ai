# Subscription plans with Razorpay

Pages: public `/pricing`, checkout `/checkout/<plan-id>`, `/payment/success`, `/payment/failed`, `/purchases` (my purchases), `/contact`, `/faq`, `/refund`, `/privacy`, `/terms`. In the admin panel: **Plans** and **Orders**.

Policy built in: **a plan is paid for a fixed period (1, 3, 6 or 12 months), no auto-renew, no refunds, no GST.** If you register for GST later, change the checkout lines and the Refund page.

## 1. Set it up (about 20 minutes)

1. Make a Razorpay account. Use **Test Mode** first. For live payments Razorpay asks for KYC (PAN, bank account, a description of your business). Rules change, so read what they ask for today.
2. Razorpay dashboard → Account & Settings → **API Keys** → generate a key. You get a **Key Id** and a **Key Secret**.
3. Put the Key Id in `wrangler.toml` (`RAZORPAY_KEY_ID`). It is public.
4. Set the two secrets (they are never written in a file):
   ```
   npx wrangler pages secret put RAZORPAY_KEY_SECRET
   npx wrangler pages secret put RAZORPAY_WEBHOOK_SECRET
   ```
   For the webhook secret, make up a long random text, and use the same text in step 5.
5. Razorpay dashboard → **Webhooks** → Add:
   - URL: `https://YOUR-SITE/api/razorpay-webhook`
   - Secret: the text from step 4
   - Events: `payment.captured`, `order.paid`, `refund.processed`
6. Apply the database migrations: `npm run db:migrate` (0012 adds `plans`, `plan_courses`, `subscriptions` and drops the old per-course prices: read it first, it deletes data).
7. Fill in `apps/web/src/config/site.ts`: `CONTACT_EMAIL`, `BUSINESS_NAME`, `BUSINESS_PLACE`, `LEGAL_UPDATED`.
8. Admin → **Plans** → **New plan**: name, price (499 means ₹499), period, features (one per line) and the courses it covers. Put it on sale when it is ready. There is one price and currency per plan (no country prices); the currency must be enabled in your Razorpay account.
9. Deploy, then pay once in Test Mode with Razorpay's test card or UPI details (see their docs). Check: the course opens, the order shows in My purchases, the order shows in the admin Orders tab.
10. Go live: switch to Live keys (new Key Id and secret), and add the webhook again in Live mode.

## 2. How a payment flows

1. Learner clicks Subscribe on `/pricing` → `/checkout/<plan-id>` → the server makes an order using the price in the `plans` table.
2. Razorpay's box opens. The learner pays.
3. The browser sends Razorpay's three values to the server. The server checks the signature, asks Razorpay's API if the payment is **captured** for **this order, amount and currency**, then starts the subscription.
4. If the learner closes the tab early, Razorpay's webhook does the same job.
5. A full refund made in the Razorpay dashboard ends the subscription (webhook `refund.processed`). A part refund keeps it.

## 3. Things to know

- A plan gives access for its period. After it ends, the learner can pay again to renew (renewal is allowed only after the period has ended; replays of old payments never extend it).
- Access is computed live from the plan's course list: courses you add to a plan open for current subscribers, removed ones close. Price changes never touch people who already paid.
- A plan someone has subscribed to cannot be deleted, only taken off sale.
- Old single-course purchases and admin grants keep working.
- Razorpay Checkout needs `checkout.razorpay.com` and `api.razorpay.com` in the Content Security Policy (already in `apps/web/public/_headers`).
- Auto-capture must be on in Razorpay (the default).

## Team seats

A plan has `seats` (accounts, the buyer included; 1 = single person). The buyer adds members by their Google email
on the dashboard. Members get access through the buyer's subscription: when it ends or is revoked, theirs ends too.
Run `npm run db:migrate` before deploying (migrations 0015 and 0016). The buyer can remove 2 members in any 30 days. Every removal counts.
