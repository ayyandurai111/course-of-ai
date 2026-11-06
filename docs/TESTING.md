# Tests

One-time setup: `npm install` (Node 22), then `npx playwright install chromium` (browser tests only).

| Command                             | What it checks                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:backend`              | The real server code (`server/`: account, courses, MCP) against an in-memory database: enrollment rules, OAuth tokens, every MCP tool, no leaks between learners or courses, progress, security checks. File: `tests/backend/functions.test.mjs`.                                                                                                                                              |
| `npm run test:backend` (admin part) | The admin panel, in `tests/backend/admin.test.mjs`: access, input checks, overview numbers and funnel, learner list (search, filters, sort, 25 per page), learner detail, grant / revoke / restore, publish / unpublish, the audit log (including a failed audit write), activity, CSV export and CSV injection, rate limits, and no lesson text in any answer.                                |
| `npm run test:backend` (D1 part)    | `tests/backend/d1.test.mjs` runs the REAL SQL on real SQLite: the schema and its checks, foreign keys, the New/Updated triggers, the query builder (`server/db.ts`), the publish SQL (quotes, size limit, republish is a no-op), and the whole stack (Supabase token check, account API, MCP, admin) end to end.                                                                               |
| `npm run test:lessons`              | The Python code of all the lessons (2 to 16), with a scripted fake model and the real `server.py` tools: the loop, tool errors, context trimming, memory, helper agents, the safety gate and path fence, traces and evals, checkpoints, budgets, the worker, skills (finding, loading, approving and running them), hooks, self-checking and streaming. File: `tests/lessons/test_lessons.py`. |
| `npm run test:web`                  | The real website in headless Chromium against the real server code (not part of `npm test`: a few dashboard checks still use selectors from an older design and need updating): sign in with Google, enroll, the connect steps for each app, the OAuth consent page, progress, errors, phone layout and dark mode. Screenshots go to `build/test/screenshots/`. File: `tests/web/e2e.mjs`.     |
| `npm run test:unit`                 | Vitest unit tests for the website: `connectText` snippets, and the admin helpers (CSV escaping, day buckets, chart scaling, date text).                                                                                                                                                                                                                                                        |

`npm test` runs the backend and lesson tests. Generated output (bundled functions, bundled site, screenshots) goes to `build/test/`, which is git-ignored.

## What is real and what is a stand-in

Real: all of your code (functions, website, publish script, lesson code, teacher text).

Stand-ins, in `tests/shims/`: the database in the function tests (a small in-memory version; the real SQL is in d1.test.mjs), Supabase Auth (`/auth/v1/user`), `hono`, `mcp-lite`, `zod`, `@supabase/supabase-js`, the `openai` client and the `mcp` Python package.

So these tests prove that your logic is right. They cannot prove that the real libraries behave exactly like the stand-ins, and D1 itself is replaced by SQLite (same SQL dialect). After you deploy, run the curl checks in [MCP_TOOLS.md](MCP_TOOLS.md) once as the final check.

## Responsive test (all devices)

    npx playwright install chromium   (once)
    npm run test:responsive           (add -- --shots to save screenshots to build/responsive/)

Opens the landing page, login, the privacy and terms pages, dashboard, every admin tab (overview, learners, courses, activity), the learner panel, the confirm box and "Allow this app?" pages at 13 sizes: a 320px phone, iPhone SE/14/14 Pro Max, Pixel 7, Galaxy S9+, a phone held sideways, iPad Mini, iPad Pro in both directions, a laptop, a full-HD desktop and an ultrawide. It fails when a page scrolls sideways, anything sticks out past the screen edge, a button or link is smaller than about 40px on a touch screen, or a page shows nothing. It also lists text smaller than 12px.

Admin pages are checked with 30 sample learners, so the list has two pages. On touch screens every admin control must be at least 40px. If Playwright cannot find its browser (version mismatch), point it at a Chromium you already have: `CHROMIUM_PATH=/path/to/chrome npm run test:responsive`.

## Mutation check for the admin panel

To prove the tests would notice a mistake, break one thing on purpose, run `npm run test:backend`, and expect a failure; then undo it. Good ones to try: remove the 403 check for `admin_` actions in `server/account.ts`; make `audit()` in `server/admin.ts` ignore its error; remove the self-revoke rule; remove the formula guard in `server/csv.ts`.
