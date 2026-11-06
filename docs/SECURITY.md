# Security

## Which keys are secret

| Key                                           | Secret? | Notes                                                                                      |
| --------------------------------------------- | ------- | ------------------------------------------------------------------------------------------ |
| `ADMIN_EMAILS`                                | Yes     | A Cloudflare secret (`wrangler pages secret put`). Lists who may open `/admin`.            |
| `SUPABASE_SERVICE_ROLE_KEY`                   | Yes     | Not used by the running site at all. Only for the one-time `data:export` on your computer. |
| `VITE_SUPABASE_ANON_KEY`, `SUPABASE_ANON_KEY` | No      | Public by design. It can only ask Supabase who owns a token.                               |
| `VITE_GOOGLE_CLIENT_ID`                       | No      | Public by design (Google's client id). The client SECRET stays only inside Supabase.       |

Google sign-in uses Google's own library. Each login carries a one-time nonce (Google signs its SHA-256 into the ID token, Supabase checks the original), so a captured ID token cannot be replayed. The Content-Security-Policy lets the site load only `https://accounts.google.com/gsi/client` as a script and `/gsi/` for Google's frame, styles and connection. Google only returns tokens to the origins you list under **Authorized JavaScript origins**, so keep that list to your own addresses.

Only `VITE_*` variables are bundled into the website. `npm run build:check` (run by `npm run deploy` and CI) scans `apps/web/dist` for `SERVICE_ROLE`, `sb_secret_...` keys, `CLOUDFLARE_API_TOKEN`, `ADMIN_EMAILS` and the real admin addresses.

## Database access

The browser has no database access at all: D1 is reachable only through the Pages Functions binding, and every query uses bound parameters with table and column names checked in `server/db.ts`. Public data (the course list) is served by `/api/courses`, which returns published courses only, never lesson content. Learner data is only returned for the token's own user. The schema has foreign keys, CHECK constraints and a unique payment index (`migrations/0001_schema.sql`), tested against real SQLite.

## Rotation

- Learner access: tokens expire on their own. To cut an app off, remove its grant (Supabase dashboard, Authentication, OAuth Server) or revoke the learner's enrollment.
- Admin list: `npx wrangler pages secret put ADMIN_EMAILS`, then redeploy.

## `ADMIN_EMAILS`

A comma-separated list of emails that may open the Admin page (`/admin`) and use the admin actions. Set it once and redeploy:

    npx wrangler pages secret put ADMIN_EMAILS     (value: you@example.com,partner@example.com)

The check happens on the server (`server/account.ts`, every action that starts with `admin_`), not in the browser, so hiding the link is not the only protection. Anyone else gets "Not allowed." (403) and no data. Learner emails are personal data: only list people who should see them. See [ADMIN.md](ADMIN.md) for what the panel does.

The admin actions can change things (give, revoke and restore access, publish and unpublish a course). Rules that always apply:

- **Admin = email in `ADMIN_EMAILS` and a confirmed email.** Checked on every call.
- **Every change is written to the `admin_audit` table** (who, when, what, which learner or course). If the audit row cannot be written, the change is undone and the action fails.
- **An admin cannot revoke their own access.**
- **Input is validated:** the user id must be a UUID, the course id a slug, and the action, status, sort and mode must be on a fixed list. Anything else gets a plain 400 error.
- **Admin answers never hold lesson text,** steps, exercises, files or answers.
- **CSV export is safe in Excel:** a cell that starts with `=`, `+`, `-`, `@`, a tab or a line break gets a `'` in front, so it cannot run as a formula.
- **Rate limit:** 50 admin calls a minute per admin (on top of the 60-a-minute general limit), and 5 CSV exports a minute.
- **`admin_audit` is locked like every other table:** row level security on, nothing granted to `anon` or `authenticated`, no policy.

## Free enrollment

Anyone signed in with Google can enroll in a published course for free (the `enroll` action). Revoked learners cannot enroll again. Before you sell courses, add a payment gateway (see below) and make `enroll` refuse priced courses.

## Same-origin API (no CORS)

The website and `/api/*` share one address, so the API sends no CORS headers: other websites cannot read its answers. It uses a bearer token in a header, not cookies, so cross-site request forgery does not apply.

## Admin access needs a confirmed email

The admin actions match the logged-in email against `ADMIN_EMAILS`, and only counts emails Supabase has confirmed. In Supabase, Authentication, Providers, Email, keep "Confirm email" on, or switch email sign-up off since learners use Google.

## Limits on requests

The `account` and `mcp` functions refuse more than 60 and 120 requests a minute per learner (`429`). Bodies are capped while they are read (4 KB for `account`, 64 KB for `mcp`, 100 KB for the webhook), so a chunked upload with no `Content-Length` cannot get past the limit. An address that sends 60 refused tokens in a minute is answered `429` without another call to Supabase (requests with no token are not counted: AI apps send one first to find the sign-in address). The counters are kept in each running function instance, so they are a brake against scripts and bulk lesson copying, not an exact limit. For a hard limit, add a Cloudflare rate limiting rule (Security, WAF) in front of `/api` and `/mcp`.

## Headers on the API

Cloudflare Pages applies `_headers` to the website's files only, not to Functions. Every API answer therefore sets its own `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` (except the public course list) and `Referrer-Policy` (`server/http.ts`).

## Website protections

`apps/web/public/_headers` sends a Content-Security-Policy (scripts only from the site itself), `frame-ancestors 'none'` and `X-Frame-Options: DENY` (so the "Allow this app?" page cannot be framed), `nosniff`, a referrer policy and HSTS. Addresses the browser is sent to (the AI app's OAuth redirect) are checked first: `javascript:`, `data:` and similar are never followed. If you use a custom Supabase domain, add it to `connect-src` in `apps/web/public/_headers`.

## Paid courses (Razorpay)

Razorpay is built in (`server/payments.ts`, `server/webhook.ts`, `server/razorpay.ts`; tests in `tests/backend/payments.test.mjs`). Setup is in `docs/PAYMENTS.md`. The rules below are how it is built, and the checklist for any change. Before this, there was no gateway and the code for the earlier ones was removed completely (the database keeps the unused `price_cents` and `currency` columns on `courses` for later). When you add one, these are the rules that kept the earlier versions safe:

1. **Unlock only on the server, after a verified signature.** The webhook must check the gateway's signature on the raw request body (HMAC, constant-time compare) before it reads anything. A "success" address, or anything the browser sends, must never unlock a course on its own. If you also unlock when the learner comes back from the payment page, verify the signed values and ask the gateway's API whether the payment is really paid, and for that same account.
2. **The price comes from the `courses` table**, never from the browser. Ignore any amount or currency sent by the website.
3. **Only fully paid, captured payments count.** Ignore partial, failed, authorized-only and other event types, and answer 200 so the gateway stops retrying them.
4. **Return address fixed in code**, never from the `Origin` header the caller sent.
5. **A revoked enrollment stays revoked.** A payment only ever switches ON a course the learner has no enrollment in. It never reopens a `revoked` one, whether the revoke came from a refund or from an admin: the learner keeps the signed checkout values and Razorpay retries webhooks, so both can be replayed at will. The money stays recorded in `orders` (shown in the admin Orders tab) and an admin uses "restore" if the learner should come back. Refund events add up (the webhook also reads `amount_refunded`), so two part refunds that make the full price close the course. Unpaid orders are capped (10 an hour per learner).
6. **Secrets stay on the server**: gateway keys and webhook secrets go in Cloudflare secrets, never in a `VITE_` variable. Add them to `scripts/check-no-secrets.mjs` so the build fails if one reaches the website.
7. **Check any address you send the browser to** (the payment page) is on the gateway's own https domain.
8. **Close the free door**: the `enroll` action refuses priced courses (status 402). Done.
9. Add the same kind of tests as before: a forged signature, an edited body, a partial payment, another account's payment, and a replay of a refunded one must all unlock nothing.

## Dependencies

CI runs `npm audit --audit-level=high` and has read-only repository access. Run `npm audit` now and then, and keep Vite and Vitest up to date.

## Known limit

A learner's AI can read lesson text in order to teach it, so a determined learner can copy it. The teacher rules ask the AI not to paste whole lessons, which discourages copying but does not prevent it.

## Prices per country and the admin price screen

- **Only the server decides a price and a country.** The browser sends no country and no price that is believed. The country comes from Cloudflare (`request.cf.country`). Tests: `tests/backend/country-prices.test.mjs`.
- **Every admin price action is checked on the server**: the email must be in `ADMIN_EMAILS` and confirmed (`admin_set_price`, `admin_set_country_price`, `admin_remove_country_price`, `admin_orders`). Hiding the screen is not the protection. The API uses a login token in a header, not a cookie, so a page on another site cannot make an admin's browser change a price (no CSRF).
- **Input is checked before the database is touched**: country must be in the ISO list, the price a whole number from 1.00 to 1,00,000.00 (default price may be 0), the currency one of eight two-decimal currencies. The database has the same limits as CHECK rules (`migrations/0003_country_prices.sql`) as a second wall.
- **A typo needs a "yes"**: changing an existing price to 5x more, 5x less, or another currency is refused (409) unless the request carries `confirm: true`. The admin screen asks first.
- **Every change is in the audit log** with the old and the new value. If the log cannot be written, the price change is undone.
- **The price shown is the price charged**, and the checkout refuses if the price changed since the page was shown.
- **Make the admin Google account safe**: turn on 2-step verification for every email in `ADMIN_EMAILS`, and keep that list short. Someone who controls an admin account can change prices.
