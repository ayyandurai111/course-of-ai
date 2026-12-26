# Test account login: removal and test report

Date: 2026-11-18

## What it was

An "Open test account" button on the login page. When the server had `TEST_LOGIN_ENABLED=true`, one click signed in as the shared learner `test-learner@course-of-ai.test`, who was given every course (published or not) for free, with no end date.

## What was removed

| Area    | File                                      | Change                                                                                            |
| ------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Server  | `server/testLogin.ts`                     | Deleted (the `/api/auth/test-login` plugin, the shared user, the "enroll in every course" SQL)    |
| Server  | `server/betterAuth.ts`                    | Removed the import and the plugin line                                                            |
| Server  | `server/env.ts`                           | Removed the `TEST_LOGIN_ENABLED` setting                                                          |
| Website | `apps/web/src/features/auth/AuthForm.tsx` | Removed the status check, the click handler and the button. Only "Continue with Google" is left   |
| Website | `apps/web/src/styles/pages.css`           | Removed the `.test-login` styles                                                                  |
| Config  | `.env.example`                            | Removed the `TEST_LOGIN_ENABLED` note                                                             |
| Docs    | `docs/AUTH.md`, `docs/MCP_TOOLS.md`       | Removed the "Test account button" section and the mention of the test login                       |
| Tests   | `tests/backend/better-auth.test.mjs`      | Removed the 7 test-account tests                                                                  |
| Tests   | `tests/helpers/server.mjs`                | Removed the fake `/api/auth/test-login` stand-in                                                  |
| Tests   | `tests/web/responsive.mjs`                | Removed the "login-test-account" page; the "login" page still checks that no test button is drawn |
| Tests   | `tests/shims/better-auth-browser.mjs`     | Removed the cookie fallback made only for the button                                              |

Left on purpose: the `testLogin()` helper in `tests/shims/better-auth-browser.mjs`. It is the fake Google sign-in used by the website tests, not part of the product. `docs/SECURITY_AUDIT.md` is a historical record and was not rewritten.

## Guards added (so it cannot come back unnoticed)

In `tests/backend/better-auth.test.mjs`, group "no test-account login exists":

1. GET and POST `/api/auth/test-login` answer 404, set no cookie and create no user, with the flag unset and with the old `TEST_LOGIN_ENABLED=true`.
2. A scan of `server/`, `functions/`, `apps/web/src/`, `wrangler.toml` and `.env.example` fails if `test-login`, `testLogin`, `TEST_LOGIN_ENABLED`, `test-learner@` or `Open test account` appears.

## Test results

| Check                                                                             | Result                                                                   |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `npm run typecheck` (website and server)                                          | Pass                                                                     |
| `npm run test:auth` (real SQLite)                                                 | 18 / 18 pass (was 23: 7 removed, 2 added)                                |
| `npm run test:payments`                                                           | 188 / 188 pass                                                           |
| `npm run test:backend`                                                            | 215 / 216 pass; the 1 failure is in the original too (see below)         |
| `npm run build` + `check-no-secrets`                                              | Pass; no test-login text in `apps/web/dist`                              |
| Login page in the browser (`test:responsive`, "login" page, all devices that ran) | Pass: Google button present, no test button                              |
| Prettier on the changed files                                                     | Clean for the test file I edited; other warnings are in the original too |

## Failures that already existed (not caused by this change)

Checked by running the same commands on the untouched zip:

- `test:backend` "no secret-looking value is committed": the test reads a `.github` folder that is not in the zip.
- `test:lessons`: 3 failures and 116 errors (for example `module 'server' has no attribute 'mcp'`, a lesson note missing `check_answer`). Same numbers before and after.
- `test:responsive`: "dashboard" (a 203x21 title button is too small to tap) and "profile-menu" (menu shows 6 links, expected 2) fail on every device, also on the original.
- `npm run lint`: 2 errors in `apps/web/public/boot.js` (`window` / `document` not defined).
- Because `npm test` chains with `&&`, the first failure (`test:backend`) stops it before `test:auth` and `test:lessons`; run those separately.

## Not tested

- Real Google sign-in (cannot be called from the test sandbox).
- The full responsive run did not finish on every device (the browser is slow here); login was checked on all devices that completed.
- `test:web` (older end-to-end suite) was not run; the docs already say some of its selectors are out of date.

## Before you deploy

- Delete `TEST_LOGIN_ENABLED` from any Cloudflare Pages Preview variable and from local `.dev.vars`. It is ignored now, but there is no reason to keep it.
- Delete the `test-learner@course-of-ai.test` user from any staging or preview database where it was created. Enrollments, progress, sessions and consents all reference the user with `ON DELETE CASCADE`, so one statement removes everything:

      DELETE FROM users WHERE email = 'test-learner@course-of-ai.test';
