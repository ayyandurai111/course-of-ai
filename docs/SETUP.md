# Setup (first time, about 15 minutes, all free)

What you need: Node.js 22, a free **Cloudflare** account (hosting, database, functions) and a Google Cloud project (for "Continue with Google"). No other service.

```
Browser (React, Cloudflare Pages)
   │ Google sign-in (our own, Better Auth)   courses, enroll, admin
   ▼                                              ▼
/api/auth  (Pages Function)            /api/account, /api/courses   (Pages Functions)
   │                                              │
AI app (Claude, Cursor…) ──► /mcp  (Pages Function, OAuth from our own /api/auth)
                                                   ▼
                                       Cloudflare D1 (SQLite database)
```

## 1. Install

```bash
npm install
cp .env.example .env
npx wrangler login          # opens a browser, log in to Cloudflare
```

## 2. Google sign-in (our own)

Follow [AUTH.md](AUTH.md): create the Google OAuth client, put the Client ID in `wrangler.toml`, and set the secrets `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET` and `ADMIN_EMAILS`. The Google redirect address is `https://YOUR-SITE/api/auth/callback/google`.

## 3. Create the Cloudflare database (D1, free)

```bash
npx wrangler d1 create course-of-ai
```

Copy the `database_id` it prints into `wrangler.toml`. Then create the tables and load the courses:

```bash
npm run db:migrate          # creates the tables in D1 (migrations/0001_schema.sql)
npm run courses:check       # preview, no network: 2 courses
npm run courses:push        # uploads courses/ into D1
```

Run `courses:push` again whenever you change a lesson. It updates what exists. Coming from the Supabase version? See "Moving from Supabase" in [AUTH.md](AUTH.md).

## 4. Create the Pages project and deploy

```bash
npx wrangler pages project create course-of-ai --production-branch main
npm run deploy              # builds, checks for leaked secrets, uploads site + functions
```

Set the admin list (who may open `/admin`) as a secret, then redeploy once so it applies:

```bash
npx wrangler pages secret put ADMIN_EMAILS     # e.g. you@gmail.com,partner@gmail.com
```

Your site is at `https://course-of-ai.pages.dev` (or the name you chose). The website needs no build variables except the optional `VITE_SITE_URL`. If you connect a GitHub repo in the Cloudflare dashboard instead, set the build command to `npm run build:check` and the output directory to `apps/web/dist`.

## 5. Run it on your computer

```bash
cp .env.example .dev.vars   # then keep only: BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ADMIN_EMAILS (see the bottom of the file)
npm run db:migrate:local && npm run courses:push -- --local
npm run dev                 # terminal 1: the website (port 5173)
npm run dev:api             # terminal 2: functions + a local D1 (open http://localhost:8788)
```

## 6. Connect an AI app and check

Sign in, enroll in a course, then use **Connect your AI app**. The address is `https://YOUR-SITE/mcp`. There is no key to copy:

- **Claude website:** Settings → Connectors → Add custom connector, paste the address, Add, Connect.
- **Claude Code:** `claude mcp add --transport http ai-courses https://YOUR-SITE/mcp`, then `/mcp` → Authenticate.

A browser window opens: log in, click **Allow**. Say "Show my courses."
