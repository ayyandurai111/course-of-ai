# The Account page

Dashboard → **Account** (`#account`). Code: `apps/web/src/features/dashboard/Account.tsx`, server: `server/profile.ts`.

| Part              | What it shows                                                                                                                                                                                                  | Where the data comes from                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Profile           | Google picture, name, email, "Email verified", member since, last sign-in                                                                                                                                      | the signed-in session + `profile_get` (`users` table, `account` table)                             |
| Plan and billing  | each plan: active/ended, valid until, days left, Renew (ended plans), group-study link; for a team plan the buyer adds and removes members (`TeamSeats.tsx`); links to payment history, pricing, refund policy | `status.subscriptions` (the `subscriptions` of the status call)                                    |
| Connected AI apps | the apps the learner clicked "Allow" for, with **Remove access**; the MCP address                                                                                                                              | `apps_list` / `apps_revoke` (`oauthConsent`, `oauthClient`; revoke also deletes that app's tokens) |
| Security          | the devices signed in (browser, system, address, last used), sign out one / all others / this device                                                                                                           | Better Auth's own `listSessions`, `revokeSession`, `revokeOtherSessions`                           |
| Delete account    | a "Danger zone" card: lists what is erased and what is kept, warns about an active plan, and asks the learner to type their email before **Delete my account forever**                                         | `account_delete` (`deleteAccount` in `server/profile.ts`)                                          |

Rules: every action only touches the caller's own rows. An app's name is chosen by the app, so it is shown as plain text only.
An access token already handed to a removed app lasts at most 30 minutes (`ACCESS_TOKEN_SECONDS`); the enrollment is checked on
every MCP call anyway. No database migration is needed. Tests: `tests/backend/profile.test.mjs`, `apps/web/src/lib/device.test.ts`.

## Deleting an account

`account_delete` needs `confirm` = the account's email, typed by the learner and checked again on the server (case and
surrounding spaces ignored). It is rate-limited (5 a minute) and runs as **one batch**, so a failure leaves the account whole.

- **Erased:** the `users` row and, through `ON DELETE CASCADE`, sessions, the Google link, AI-app consents and tokens,
  enrollments, subscriptions (and the team members listed under them), progress, lesson state, goals, trial joins and
  visual-lesson progress. Cleaned by hand because they have no foreign key: group-study rooms and calls, meetings the learner
  made or whose team they own, their seat in other meetings, and their email on other people's teams (this is not counted as
  a seat change for the owner).
- **Kept on purpose:** `orders` (money records, no foreign key, see migration 0002) and `admin_audit`. They hold a user id
  but no name or email.
- **Not touched:** the learner's Google account. Signing in with Google again creates a brand-new learner.
- No refund is made. The page warns when a paid plan is still active (and when a team would lose access).
- A new table that points at `users` must be cleaned here too. The test "no table may keep a row that points at the deleted
  learner" scans every table for `user_id`, `userId`, `owner_id`, `creator_id` and `host_id` and fails if one is missed.

Tests: `tests/backend/profile.test.mjs` (the "delete account" group).
