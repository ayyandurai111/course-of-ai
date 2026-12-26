# Course of AI: website + hosted MCP server (100% free on Cloudflare)

Learners sign in with Google, enroll in courses, get an MCP URL, and connect their AI app (Claude Code, GitHub Copilot, OpenAI Codex, Cursor, Google Antigravity) by signing in with OAuth. The AI then teaches the enrolled courses lesson by lesson. Courses a learner has not enrolled in are never shown to their AI.

```
Browser (React, Cloudflare Pages)
   │  Google sign-in (our own, Better Auth)            courses, enroll, admin
   ▼                                                          ▼
/api/auth  (Pages Function)                      /api/account  /api/courses   (Pages Functions)
   │  sessions, OAuth server for AI apps                      │
AI app (Claude Code, Cursor...) ──► /developer/mcp  (Pages Function)  ▼
   OAuth sign-in (our own server, /api/auth)      Cloudflare D1: users, sessions, courses, lessons, enrollments, progress
```

## One MCP server per course category

Every course belongs to a category (`courses/categories.json`: `developer`, `professional` and `ml-dl-engineer`, the ML & DL Engineer category with four-step lessons and a Google Colab snippet, `server/mlMcp.ts`). Each category has its own MCP address,
`https://<site>/<category>/mcp`, for example **`https://<site>/developer/mcp`**, and it shows the AI app only the courses of that
category. The old address `/mcp` still works and means `developer`, so apps that connected earlier keep working.

## Free trial

Lessons 1 and 2 of every **published** course are free for any signed-in learner (no payment, no enrollment).
Lesson 3 and up need a subscription plan that includes the course. The limit is one number, `FREE_TRIAL_LAST_LESSON` in
`server/order.ts`. It is enforced on the server in `server/mcp.ts` (every lesson tool), never only in the website.
Lesson 2 still needs lesson 1 (the introduction) done first, and progress made in the trial is kept after the learner subscribes.

## Quick start

```bash
npm install
npx wrangler login
npx wrangler d1 create course-of-ai   # paste the database_id into wrangler.toml
npm run db:migrate && npm run courses:push
npm run deploy
```

First time? Read [docs/SETUP.md](docs/SETUP.md). Sign-in is our own Google OAuth: [docs/AUTH.md](docs/AUTH.md).

## Folders

| Folder        | What is in it                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| `apps/web/`   | The React + Vite + TypeScript website. Site name: `src/config/site.ts`. `public/_headers` has the security headers. |
| `functions/`  | Cloudflare Pages Functions: thin entry points (`/api/account`, `/api/courses`, `/<category>/mcp`, well-known).      |
| `server/`     | The server code: D1 query layer, sign-in (Better Auth), account + admin logic, MCP server, teacher guide.           |
| `migrations/` | The D1 database schema (SQLite). Add a new numbered file for every change.                                          |
| `courses/`    | The course content: one folder per course.                                                                          |
| `scripts/`    | `publish-courses.mjs`, `gen-auth-schema.mjs`, `check-no-secrets.mjs`.                                               |
| `tests/`      | Backend, real-SQLite, lesson and browser tests, with stand-ins in `shims/`.                                         |
| `docs/`       | Setup, architecture, deployment, security, the admin panel and more.                                                |
| `skills/`     | `ml-visual-lesson`: the skill for writing ML & DL Engineer lessons (copy it into your AI app's skills).             |

## npm scripts

| Script                                | What it does                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------- |
| `dev` / `dev:api`                     | Website (5173) / functions + local D1 (8788, open this one).                  |
| `build` / `build:check` / `deploy`    | Build / build + secret scan / build, scan and upload to Cloudflare.           |
| `db:migrate` / `db:migrate:local`     | Apply `migrations/` to the Cloudflare D1 / to your local test D1.             |
| `courses:check` / `courses:push`      | Preview (no network) / upload all courses (`-- --local` for local D1).        |
| `courses:sql`                         | Write the SQL to `build/courses-sql/`.                                        |
| `typecheck` / `lint` / `format:check` | Types, ESLint, Prettier. `format` fixes.                                      |
| `test`                                | `test:backend` and `test:lessons`. Also `test:auth`, `test:unit`, `test:web`. |

## Docs

[SETUP](docs/SETUP.md) · [ARCHITECTURE](docs/ARCHITECTURE.md) · [DEPLOYMENT](docs/DEPLOYMENT.md) · [ADDING_A_COURSE](docs/ADDING_A_COURSE.md) · [MCP_TOOLS](docs/MCP_TOOLS.md) · [ADMIN](docs/ADMIN.md) · [TESTING](docs/TESTING.md) · [SECURITY](docs/SECURITY.md) · [TROUBLESHOOTING](docs/TROUBLESHOOTING.md)

## Continue where you stopped

Each learner has two separate places per course, so one never moves the other:

- **AI teacher (MCP):** lesson and step, in `lesson_state`.
- **Visual lessons (website):** lesson and step, in `visual_state` (migration 0014).

## Group study meetings

The dashboard has a **Group study** tab for team plans (`apps/web/src/features/study/GroupStudy.tsx`, server: `server/meetings.ts`, migration 0020).
Anyone on a team plan makes a meeting: a name, a course card, a time (now, in 30 min, in 1 hour, tomorrow 9 AM, or any date and time) and the teammates it is for.
The maker gets a link to share (`/study?meeting=<id>`). Picked teammates see a meeting card on their own dashboard with a **Join** button and, until it starts, a live countdown.

- The link opens only for the maker and the picked people, while they are on the team plan. This is checked on every request, so a removed member is locked out on their next call.
- The room opens 10 minutes before the start (`EARLY_MS`) and the meeting is over 4 hours after it starts (`DURATION_MS`). The countdown follows the server's clock.
- Every meeting has its own video room and its own "follow the leader" lesson: the call tables use `plan_id = 'm-<id>'`.
- Limits: 10 open meetings per person, 60 letters in a name, up to 6 people in a call.
- Tests: `tests/backend/meetings.test.mjs` (backend) and `apps/web/src/lib/countdown.test.ts` (timer).
