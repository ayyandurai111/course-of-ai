# Security

## Which keys are secret

| Key                                              | Secret? | Notes                                                                                                    |
| ------------------------------------------------ | ------- | -------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                             | Yes     | Signs sessions and encrypts stored Google tokens. A Cloudflare secret (`wrangler pages secret put`).     |
| `GOOGLE_CLIENT_SECRET`                           | Yes     | A Cloudflare secret. Never in a file or in the website bundle.                                           |
| `ADMIN_EMAILS`                                   | Yes     | A Cloudflare secret. Lists who may open `/admin`.                                                        |
| `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Yes     | Cloudflare secrets (see PAYMENTS.md).                                                                    |
| `GOOGLE_CLIENT_ID`, `RAZORPAY_KEY_ID`            | No      | Public by design (in `wrangler.toml`). Replace the `rzp_test_` Key ID with the live one before you sell. |

Sign-in is our own: Google OAuth through Better Auth (see AUTH.md). The website uses a signed, HttpOnly session cookie. AI apps use an OAuth access token (a JWT we sign) that works only at the MCP address it was issued for (`/<category>/mcp`, or the old `/mcp`).

`npm run build:check` (run by `npm run deploy` and CI) scans `apps/web/dist` for the secret names above, Google client secrets (`GOCSPX-`), `CLOUDFLARE_API_TOKEN`, `ADMIN_EMAILS` and the real admin addresses.

## Database access

The browser has no database access at all: D1 is reachable only through the Pages Functions binding, and every query uses bound parameters with table and column names checked in `server/db.ts`. Public data (the course list) is served by `/api/courses`, which returns published courses only, never lesson content. Learner data is only returned for the signed-in learner. The schema has foreign keys, CHECK constraints and a unique payment index (`migrations/0001_schema.sql`), tested against real SQLite.

## Rotation

- Learner access: access tokens for AI apps live 30 minutes (`ACCESS_TOKEN_SECONDS` in `server/betterAuth.ts`) and the learner's enrollment is checked on every call, so revoking an enrollment cuts an app off at once. To cut an app off without touching the enrollment, delete the learner's rows in `oauthConsent`, `oauthAccessToken` and `oauthRefreshToken`; the app's JWT then stops working at the latest when it expires.
- Admin list: `npx wrangler pages secret put ADMIN_EMAILS`, then redeploy.
- Signing keys: Better Auth keeps its keys in the `jwks` table. Deleting them signs every AI app out (they sign in again).

## `ADMIN_EMAILS`

A comma-separated list of emails that may open the Admin page (`/admin`) and use the admin actions. Set it once and redeploy:

    npx wrangler pages secret put ADMIN_EMAILS     (value: you@example.com,partner@example.com)

The check happens on the server (`server/account.ts`, every action that starts with `admin_`), not in the browser, so hiding the link is not the only protection. Anyone else gets "Not allowed." (403) and no data. Learner emails are personal data: only list people who should see them. See [ADMIN.md](ADMIN.md) for what the panel does.

The admin actions can change things (give, revoke and restore access, publish and unpublish a course). Rules that always apply:

- **Admin = email in `ADMIN_EMAILS` and a confirmed email.** Checked on every call.
- **Every change is written to the `admin_audit` table** (who, when, what, which learner or course). If the audit row cannot be written, the change is undone and the action fails.
- **An admin cannot revoke their own access.**
- **Input is validated:** the user id must be a UUID, the course id a slug, and the action, status, sort and mode must be on a fixed list. Anything else gets a plain 400 error.
- **Admin answers never hold lesson text,** steps, files or answers.
- **CSV export is safe in Excel:** a cell that starts with `=`, `+`, `-`, `@`, a tab or a line break gets a `'` in front, so it cannot run as a formula.
- **Rate limit:** 50 admin calls a minute per admin (on top of the 60-a-minute general limit), and 5 CSV exports a minute.
- **`admin_audit` is only reachable through the server:** the browser has no database access at all.

## Free enrollment

Anyone signed in with Google can enroll in a published course for free (the `enroll` action). Revoked learners cannot enroll again. Before you sell courses, add a payment gateway (see below) and make `enroll` refuse priced courses.

## Same-origin API (no CORS)

The website and `/api/*` share one address, so the API sends no CORS headers: other websites cannot read its answers. The website door uses the session cookie, so it also refuses any request whose `Origin` header is another address (`personFromSession` in `server/betterAuth.ts`) and Better Auth's own CSRF check is on. The MCP doors (`/<category>/mcp`) ignore cookies and accepts only an OAuth access token; the website door ignores bearer tokens.

## What an AI app's token must be

`/mcp` accepts a token only if all of these hold (`personFromAccessToken`): an asymmetric signature from our own keys (never `none` or `HS*`), issuer `<site>/api/auth`, audience `<site>/<category>/mcp` (the address being called: a token for `/developer/mcp` is refused at `/mcp` and at any other category, and the old `/mcp` has its own audience), not expired, token type `at+jwt`, a `client_id`, and a learner that still exists. The JWT that the jwt plugin can mint for a website session is kept out in three ways: the `set-auth-jwt` header is switched off, its audience is pinned elsewhere, and it has no `at+jwt` type or `client_id`. Tests: `tests/backend/better-auth.test.mjs` ("ATTACK: a website session token must never open /mcp").

## AI apps register themselves

Any program can register as an OAuth client (that is how Claude Code and Cursor connect), so an app's name proves nothing. The Allow page therefore shows where the browser will go back to, marks apps on this computer, refuses unsafe addresses (`javascript:`, `data:`...) and tells the learner to press Deny when the address is not recognised. Registration is limited to 10 per address per minute. To go further, allow only known apps (see Cloudflare rules below).

## Admin access needs a confirmed email

The admin actions match the signed-in email against `ADMIN_EMAILS`, count only emails Google has confirmed, and require the person to have signed in with Google (`isAdminUser` in `server/auth.ts`).

## Limits on requests

The `account` and `mcp` functions refuse more than 60 and 120 requests a minute per learner (`429`). Bodies are capped while they are read (4 KB for `account`, 64 KB for `mcp`, 100 KB for the webhook), so a chunked upload with no `Content-Length` cannot get past the limit. An address that sends 60 refused tokens in a minute is answered `429` without another token check (requests with no token are not counted: AI apps send one first to find the sign-in address). The counters are kept in each running function instance, so they are a brake against scripts and bulk lesson copying, not an exact limit. For a hard limit, add a Cloudflare rate limiting rule (Security, WAF) in front of `/mcp`, `/<category>/mcp` and `/api/auth/*` (above all `/api/auth/oauth2/register` and `/api/auth/oauth2/token`). This is a setting in your Cloudflare account, not code, and it is the one fix this repository cannot make for you.

## Headers on the API

Cloudflare Pages applies `_headers` to the website's files only, not to Functions. Every API answer therefore sets its own `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` (except the public course list) and `Referrer-Policy` (`server/http.ts`).

## Website protections

`apps/web/public/_headers` sends a Content-Security-Policy (scripts only from the site itself), `frame-ancestors 'none'` and `X-Frame-Options: DENY` (so the "Allow this app?" page cannot be framed), `nosniff`, a referrer policy and HSTS. Addresses the browser is sent to (the AI app's OAuth redirect) are checked first: `javascript:`, `data:` and similar are never followed.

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

CI runs `npm audit --audit-level=high` and has read-only repository access. Run `npm audit` now and then, and keep Hono, Better Auth and Vite up to date. (Remaining advisories are in dev-only linting packages.)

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
