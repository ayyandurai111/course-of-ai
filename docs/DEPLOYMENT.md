# Deployment (Cloudflare Pages, free)

Everything runs on Cloudflare's free plan: static site (Pages), `/api/*` and `/mcp` (Pages Functions), data (D1). Supabase only signs people in with Google.

## Deploy

`npm run deploy` = `build:check` (build + secret scan) then `wrangler pages deploy` (uses `wrangler.toml`: output `apps/web/dist`, functions from `functions/`, D1 binding `DB`).

Database changes: add a new file `migrations/0002_….sql` (never edit an applied one) and run `npm run db:migrate`.

## Settings

| Setting                                       | Where                                    | Public or secret                          |
| --------------------------------------------- | ---------------------------------------- | ----------------------------------------- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | `.env`, or Pages build settings          | Public (bundled into the site)            |
| `VITE_GOOGLE_CLIENT_ID`                       | `.env`, or Pages build settings          | Public (Google client id, not the secret) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`           | `wrangler.toml` `[vars]`                 | Public                                    |
| `ADMIN_EMAILS`                                | `wrangler pages secret put ADMIN_EMAILS` | Secret                                    |
| `DB` (D1 binding)                             | `wrangler.toml`                          | n/a                                       |
| `SUPABASE_SERVICE_ROLE_KEY`                   | `.env` on your computer, migration only  | **Secret**, never in Cloudflare           |

Security headers (CSP, frame blocking) are in `apps/web/public/_headers`. `/oauth/consent` and other pages work through `apps/web/public/_redirects`.

## Free-plan limits to know (check Cloudflare's current numbers before launch)

- Pages Functions free plan: about 100,000 requests a day and 10 ms CPU per request. Lesson reads and enrollments are tiny. The **admin panel loads every learner** and can exceed 10 ms with thousands of learners; if it errors, use the Workers Paid plan ($5/month) or filter less.
- D1 free plan: 5 million rows read and 100,000 rows written a day, 5 GB storage, 50 queries per request. The code is written to stay under 50 queries per request.
- One SQL statement may be at most about 100 KB, so a single lesson (text + code files) must stay under that. `npm run courses:check` tells you if one is too big.
- No R2 (file storage) is used: course images are static files in `apps/web/public/`. If you later need uploads, add an R2 bucket binding in `wrangler.toml` (free tier: 10 GB).

## Payments

No payment gateway is connected. Enrollment is free. See [SECURITY.md](SECURITY.md#adding-a-payment-gateway-later) before adding one.

## Paid courses

See `docs/PAYMENTS.md`.

## Legal pages

The site has three public pages: `/privacy`, `/terms` and `/refund` (no refunds, no GST) (file: `apps/web/src/features/legal/Legal.tsx`). Links to them are in the footer of every page and under the Google sign-in button.

Before you go live, open `apps/web/src/config/site.ts` and set `CONTACT_EMAIL` and `LEGAL_UPDATED`. Then read both pages once and change anything that is not true for you (for example, if you add paid courses or a new service that handles learner data). These pages are a plain starting text, not legal advice. Have a lawyer check them if you charge money or serve learners in places with strict privacy laws.
