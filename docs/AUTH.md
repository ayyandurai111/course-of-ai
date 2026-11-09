# Sign-in: our own Google OAuth (Better Auth)

No Supabase and no third-party sign-in server. Everything runs in your Cloudflare Pages Functions and your D1 database.

| Door                     | Credential                                                                  | Code                                           |
| ------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------- |
| Website (`/api/account`) | Signed, HttpOnly session cookie set after "Continue with Google"            | `server/betterAuth.ts` `personFromSession`     |
| AI apps (`/mcp`)         | OAuth access token (a JWT we sign), obtained after the learner clicks Allow | `server/betterAuth.ts` `personFromAccessToken` |

Each door accepts only its own credential. An AI app's token can never open the account API (admin, checkout, prices), and a cookie never opens `/mcp`.

## Addresses

| Address                                            | What                                                                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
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
- AI apps register themselves (dynamic client registration), as Claude Code and Cursor expect. Each learner still has to click Allow, and the Allow page shows the address the app returns to (taken from the signed request, so it cannot be changed).
- Not enabled: Client ID Metadata Documents. Better Auth's helper for it needs Node networking that does not run on Workers.

## Test account button (local and staging only)

Set `TEST_LOGIN_ENABLED=true` (in `.dev.vars`, or a Cloudflare Pages **Preview** variable) and the login page shows **Open test account**. One click signs in as `test-learner@course-of-ai.test`, a normal learner (not an admin) who owns every course, published or not, with no end date. Each click re-checks the list, so a course you add later is included too.

- **Off by default.** Without the variable, `/api/auth/test-login` does not exist (404) and the page draws no button. It is not in `wrangler.toml`, so a normal deploy never turns it on.
- **Never switch it on for the live site.** It gives every paid course away for free.
- A page on another website cannot trigger it (the request must come from this site).
- Code: `server/testLogin.ts` (a Better Auth plugin), `apps/web/src/features/auth/AuthForm.tsx` (the button).

## Tests

`npm run test:auth` runs the real code on real SQLite: cookies, forged and altered cookies, CSRF, admin rules, the Google redirect, dynamic registration, authorize, Allow and Deny, token, refresh, a replayed code, `/mcp` with the token, and the migration of existing learners. Only Google itself is not called.
`npm run test:backend` and `npm run test:payments` use a small fake sign-in (`tests/shims/better-auth-fake.mjs`) for everything else.
