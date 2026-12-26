# Sign-in: our own Google OAuth (Better Auth)

No Supabase and no third-party sign-in server. Everything runs in your Cloudflare Pages Functions and your D1 database.

| Door                     | Credential                                                                  | Code                                           |
| ------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------- |
| Website (`/api/account`) | Signed, HttpOnly session cookie set after "Continue with Google"            | `server/session.ts` `personFromSession`        |
| AI apps (`/mcp`)         | OAuth access token (a JWT we sign), obtained after the learner clicks Allow | `server/betterAuth.ts` `personFromAccessToken` |

Each door accepts only its own credential. An AI app's token can never open the account API (admin, checkout, prices), and a cookie never opens `/mcp`.

## Addresses

| Address                                            | What                                                                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `/api/session`                                     | Who is signed in (read from D1)                                                                                          |
| `/api/auth/*`                                      | Better Auth: sign-in, Google callback (`/api/auth/callback/google`), sign-out, OAuth authorize / token / register / keys |
| `/.well-known/oauth-authorization-server/api/auth` | OAuth discovery (RFC 8414) for AI apps                                                                                   |
| `/.well-known/oauth-protected-resource/mcp`        | Tells AI apps that `/api/auth` protects `/mcp` (RFC 9728)                                                                |
| `/oauth/login`, `/oauth/consent`                   | Website pages: log in, "Allow this app?"                                                                                 |

## Setup

1. Google Cloud Console → APIs & Services → Credentials → OAuth client (type **Web**).
   - Authorized redirect URIs: `https://YOUR-SITE/api/auth/callback/google` and, for local work, `http://localhost:8788/api/auth/callback/google`.
   - Google Auth Platform → Branding: app name, logo, authorized domain. Publish the app (In production).
2. Put the **Client ID** in `wrangler.toml` (`GOOGLE_CLIENT_ID`). It is public.
3. Set the secrets:
   ```bash
   npx wrangler pages secret put GOOGLE_CLIENT_SECRET
   npx wrangler pages secret put BETTER_AUTH_SECRET     # value from: openssl rand -base64 32
   npx wrangler pages secret put ADMIN_EMAILS
   ```
4. `npm run db:migrate` applies `migrations/0004_better_auth.sql`. It turns the existing `users` table into the Better Auth user table, so every learner keeps their id. A learner's first Google sign-in matches the row by email and attaches the Google account.
5. Local: put the same values in `.dev.vars` (see `.env.example`) and run `npm run dev:api`.

## Moving from Supabase

Learners keep their ids because the old `users` table is reused (the id was the Supabase user id). Deploy, run the migration, and everybody signs in once more with Google. AI apps that were connected must connect again once. Afterwards delete the Supabase project.

## Safety notes

- Admin: the address must be in `ADMIN_EMAILS`, verified by Google, and the learner must have signed in with Google.
- A cookie request that carries a foreign `Origin` is never treated as the learner's own (CSRF). Cookies are `SameSite=Lax`, `HttpOnly`, and `Secure` on https.
- Sessions are not cached in the cookie, so signing out takes effect at once.
- The website's session check does not go through Better Auth. `server/session.ts` verifies the cookie's signature (HMAC with `BETTER_AUTH_SECRET`) and reads `session` + `users` from D1. The page asks `GET /api/session`; only that call extends a session (30 days, at most once a day). Better Auth still does Google sign-in, sign-out, the device list, "sign out that device" (which also revokes that session's AI-app tokens) and the whole OAuth server for AI apps.
- `server/session.ts` depends on Better Auth's cookie format and `session` table. After upgrading `better-auth`, run `npm run test:auth`.
- AI apps register themselves (dynamic client registration), as Claude Code and Cursor expect. Each learner still has to click Allow, and the Allow page shows the address the app returns to (taken from the signed request, so it cannot be changed).
- Not enabled: Client ID Metadata Documents. Better Auth's helper for it needs Node networking that does not run on Workers.

## No test-account login

There is no "Open test account" button and no shared test learner. Google sign-in is the only way in, on every site (live, staging and local). The old `/api/auth/test-login` address answers 404, and `TEST_LOGIN_ENABLED` is ignored if it is still set somewhere. See [TEST_ACCOUNT_REMOVAL.md](TEST_ACCOUNT_REMOVAL.md) for what was removed and how it was checked.

To try the site as a learner, sign in with a real Google account and, from the admin panel, grant that account the course you want to see.

## Tests

`npm run test:auth` runs the real code on real SQLite: cookies, forged and altered cookies, CSRF, admin rules, the Google redirect, dynamic registration, authorize, Allow and Deny, token, refresh, a replayed code, `/mcp` with the token, and the migration of existing learners. Only Google itself is not called.
`npm run test:backend` and `npm run test:payments` use a small fake sign-in (`tests/shims/better-auth-fake.mjs`) for everything else.
