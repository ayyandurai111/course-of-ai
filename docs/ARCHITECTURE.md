# Architecture

## Components

- **Website** (`apps/web`): static React site on Cloudflare Pages. Learners sign in with Google through Supabase Auth (the only thing Supabase does). All data calls go to our own `/api/*`.
- **`/api/account`** (`functions/api/account.ts` → `server/account.ts`): actions `status`, `enroll` and the `admin_*` actions. Needs the learner's login token.
- **`/api/courses`** (`server/courses.ts`): public list of published courses for the landing page.
- **`/mcp`** (`functions/mcp/[[path]].ts` → `server/mcp.ts`): the MCP server (7 tools, Streamable HTTP, stateless). Needs an OAuth access token (the learner signs in from their AI app).
- **`/.well-known/oauth-protected-resource`**: tells AI apps that Supabase Auth is the sign-in server.
- **D1** (SQLite, `migrations/`): all data. Only the functions touch it; the browser never does.

## How a request is checked

`server/auth.ts` asks Supabase `GET /auth/v1/user` with the bearer token. Supabase verifies signature, expiry and sign-out. We then keep a copy of the learner (id, email, dates) in the `users` table, written only when something changed. `server/db.ts` is a small query builder over D1: bound parameters only, table and column names checked, JSON and boolean columns converted.

## Tables

| Table               | Purpose                                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `users`             | Our copy of each signed-in learner (id from Supabase, email, dates). The admin panel lists it.                       |
| `courses`           | One row per course. `published` rows are public (title, description, topics).                                        |
| `lessons`           | Lesson content per `(course_id, number)`. Never public.                                                              |
| `enrollments`       | One row per `(user_id, course_id)`; `status` active/revoked; `source` free/stripe/manual.                            |
| `trial_enrollments` | "Free enroll" on a paid course: the learner joined the free trial (first lessons only). Never opens the full course. |
| `progress`          | Finished lessons.                                                                                                    |
| `lesson_state`      | The last step each learner was given, so a session can resume.                                                       |
| `learner_goals`     | The goal set in lesson 1.                                                                                            |
| `admin_audit`       | Every admin change.                                                                                                  |

Triggers in the schema keep the "New / Updated" tags honest: only a real text or code change moves a lesson's `content_updated_at`.

## How AI apps sign in (OAuth only)

No API keys. An app finds the sign-in server from the `401` reply of `/mcp` (and the well-known document), registers itself with Supabase Auth, and opens a browser. The learner logs in, sees **Allow this app?** (`/oauth/consent`) and clicks Allow. Every `/mcp` request is then checked as above, and anyone without an active enrollment is refused.

## Why `list_courses` shows only enrolled courses

Every tool call loads the learner's active enrollments. A course the learner is not in gives the same answer as one that does not exist, so ids cannot be probed. The MCP server is built per request with that list baked in; nothing is shared between learners.

## Lesson content format

See [ADDING_A_COURSE.md](ADDING_A_COURSE.md). `scripts/publish-courses.mjs` reads `courses/`, turns it into SQL (`scripts/lib/sql.mjs`) and runs it on D1 with wrangler.
