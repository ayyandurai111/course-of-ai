# Paid courses with Razorpay

Pages: course page `/courses/<id>`, checkout `/checkout/<id>`, `/payment/success`, `/payment/failed`, `/purchases` (receipts), `/contact`, `/faq`, `/refund`, `/privacy`, `/terms`. In the admin panel: **Orders & prices**.

Policy built in: **one payment per course, no refunds, no GST.** The receipt says "payment receipt, not a GST tax invoice". If you register for GST later, change the receipt text (`features/shop/Purchases.tsx`), the checkout lines and the Refund page.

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
6. Apply the database migrations: `npm run db:migrate` (they add the `orders` table, and `course_prices` for country prices).
7. Fill in `apps/web/src/config/site.ts`: `CONTACT_EMAIL`, `BUSINESS_NAME`, `BUSINESS_PLACE`, `LEGAL_UPDATED`.
8. Admin → **Orders & prices** → set the default price for a course (499 means ₹499). Price 0 means free. To charge a country differently, see section 4.
9. Deploy, then pay once in Test Mode with Razorpay's test card or UPI details (see their docs). Check: the course opens, a receipt shows in My purchases, the order shows in the admin Orders tab.
10. Go live: switch to Live keys (new Key Id and secret), and add the webhook again in Live mode.

## 2. How a payment flows

1. Learner clicks Buy → `/checkout/<id>` → the server makes an order using the price in the `courses` table.
2. Razorpay's box opens. The learner pays.
3. The browser sends Razorpay's three values to the server. The server checks the signature, asks Razorpay's API if the payment is **captured** for **this order, amount and currency**, then opens the course.
4. If the learner closes the tab early, Razorpay's webhook does the same job.
5. A full refund made in the Razorpay dashboard closes the course by itself (webhook `refund.processed`). A part refund keeps it open.

## 3. Things to know

- Razorpay Checkout needs `checkout.razorpay.com` and `api.razorpay.com` in the Content Security Policy. This is already in `apps/web/public/_headers`. If the payment box does not open, check the browser console for blocked addresses and compare with Razorpay's current CSP notes.
- Auto-capture must be on in Razorpay (the default). A payment that is only "authorized" does not open the course.
- Price changes never touch people who already bought.
- Razorpay must have each currency you use switched on (INR, USD, EUR, GBP, AED, SGD, AUD, CAD are allowed in the admin). An order in a currency your account does not support fails at Razorpay, and the learner sees "Could not start the payment". Test every currency once in Test Mode.
- To give a course to someone without payment, use Admin → Learners → Grant.
- Taxes: you said you are not GST registered. Watch your yearly sales and ask an accountant when to register.
- Not built yet: coupon codes, invoices with GST, and refunds from inside the admin panel.

## 4. Prices per country

Every course has one **default price**. In admin → Orders & prices every course has two prices: **India in rupees (INR)** and **all other countries in US dollars (USD)**, for example India ₹499 and everyone else $9.99. The dollar price is the course's default price; the India price is a country price for `IN`. Remove the India price to make India pay the dollar price. Razorpay must have international payments (USD) switched on.

How it works:

- The country is the one **Cloudflare** sees for the visitor's IP address (`request.cf.country`, with the `cf-ipcountry` header only as a fallback for local runs). The browser cannot choose it, so nobody can pick a cheaper country from the page. If Cloudflare does not know the country (`XX`, `T1` for Tor), the default price is used.
- One function decides the price (`server/pricing.ts`) for the course list, the course page, the dashboard, the free "enroll" door and the checkout. What is shown is what is charged.
- At checkout the page also sends the price it showed. If an admin changed the price in the meantime, the server refuses (409) and the page shows the new price. The server's price is always the one charged.
- The order saves the amount, the currency and the visitor's country (`orders.country`). Paying is checked against the order's own amount, so a later price change never breaks or changes a payment in progress.
- A country price is never free and never below 1.00. "Free" is a choice for the whole course (default price 0). A course that is free by default can still have a price in one country: the free "enroll" button is closed there.
- If the country prices cannot be read, screens show the default price, but the **checkout and the free enroll button stop** (they never guess).
- Public answers (`/api/courses`) are `Cache-Control: private`, so Cloudflare's cache cannot show one country's price to everyone. Do not add a Cache Rule that caches `/api/courses`.
- Turn on **IP Geolocation** for your site (Cloudflare dashboard → Network). It is on by default.
- A visitor on a VPN gets the price of the VPN's country. That cannot be fully stopped. Keep country prices reasonable, so it is not worth the trouble.
