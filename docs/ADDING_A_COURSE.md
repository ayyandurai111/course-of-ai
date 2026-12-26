# Adding a course

## Faster: let Claude write it from a table of contents

The skill in `.claude/skills/toc-to-course/` creates a whole course from a TOC. In Claude Code, say "create a course from this TOC: ...". It scaffolds the folders, writes every lesson, and runs `python .claude/skills/toc-to-course/scripts/validate_course.py courses/<course-id>`. Then run `npm run courses:check` and `npm run courses:push`.

## Layout

```
courses/<course-id>/            the folder name is the course id (a short slug)
├── course.json
├── lesson-01-introduction/     lesson 1, the introduction (a normal lesson, see below)
└── lesson-02-name/        lessons are numbered 1, 2, 3 ... with no gap
    ├── lesson.md
    └── code/                   every file here is sent to the learner's AI (subfolders allowed)
```

## `course.json`

```json
{
  "title": "My New Course",
  "description": "One or two sentences.",
  "category": "developer",
  "published": true,
  "sort": 2
}
```

- `category` is the id of a category in `courses/categories.json` (default `developer`). See "Categories" below.
- `published: false` hides the course from the public list while you work. Learners already enrolled can still use it. Default is `false`.
- `sort` orders the public list (lower first). Default `0`.
- The public "highlights" list is built automatically from the lesson titles.

## Categories

Every course belongs to one category. Today there is one: `developer`. The list lives in `courses/categories.json`:

```json
[{ "id": "developer", "name": "Developer", "sort": 1 }]
```

Every category has its **own MCP server**: `https://<site>/<category>/mcp` (Developer is `https://<site>/developer/mcp`). An AI app
connected to it sees only the courses of that category. The old address `https://<site>/mcp` still works and means `developer`.

To add a new kind of course (say, Marketing):

1. Add `{ "id": "marketing", "name": "Marketing", "sort": 2 }` to `courses/categories.json`. The id becomes a web address
   (`/marketing/mcp`), so it cannot be a path the site already uses (`api`, `admin`, `learn`... `courses:check` refuses those).
2. Set `"category": "marketing"` in the new course's `course.json`.
3. Run `npm run courses:check`, then `npm run courses:push` (writes the category and the course to the database).
4. Run `npm run deploy`: the server reads the same `categories.json`, and this is what opens `https://<site>/marketing/mcp` and lets
   AI apps sign in for it.

No database migration is needed: categories are rows. A migration is only needed if the **shape** changes (for example a category
icon column): add the next numbered file in `migrations/` and run `npm run db:migrate`.

`GET /api/courses` returns each course with its `category`. `GET /api/courses?categories=1` returns the categories that have at least one published course, in order (for filter tabs).

## Lesson 1: the introduction

Every course starts at lesson 1 (never 0), and lesson 1 is the introduction: a normal lesson, `lesson-01-introduction/`, with `lesson.md` and `code/` like every other lesson. `npm run courses:check` fails if the numbers do not run 1, 2, 3 ... with no gap.

Lesson 1:

- One of its steps must end with the one open question the learner answers (what they want to build) and tell the AI to call `set_dream_agent`. The goal is then used to write every later lesson's code.
- Lesson 1 opens without a goal. Lessons 2 and up stay closed until the goal is saved **and** lesson 1 is finished (`mark_done` for lesson 1 is refused until a goal exists).
- Lesson 1 counts in "x of N lessons done" like any other lesson.

## How the code is used

The learner does not write code. Files in `code/` are **reference code**: a working generic example. The AI uses them to write the learner's own agent, for their goal, into one growing folder (named per course in `PROJECT_FOLDERS` in `server/guide.ts`; a course that is not listed gets `my-agent`). Lessons have no exercise file: step 1 teaches in words only and ends with ONE understanding question note (`Teacher note: Ask this one question and wait: ...`), the code is fetched in step 2 (a 2-step lesson: that is the last step) after the learner answered, and `mark_done` is called only after the learner has run the code and reported. The server enforces this order (see `docs/LESSON_CODE_FLOW.md`), and every `lesson.md` starts with the standard lock note: copy it from an existing lesson. Put anything you want the learner to try inside the steps themselves (with a `Teacher note:`).

## `lesson.md`

The first line is `# Lesson N: Title`. Each `## Step ...` heading starts a new step; the text before the first `##` is the lesson header. The AI teaches one step at a time. Folder names must match `lesson-<number>-<slug>`.

## Optional: a visual lesson (`visual.json`)

A lesson folder can also hold `visual.json`: a short animated diagram plus a quiz that learners watch on the website at `/learn/<course>/<lesson>`. It teaches the same lesson as `lesson.md`; the AI teacher stays the way to build and run the code.

- Make it with the `course-visual-lessons` skill (`.claude/skills/course-visual-lessons/`). It checks the file and shows a preview.
- `npm run courses:check` runs the same checks again (every quoted `src` line must exist in `lesson.md`, every number shown must appear in the lesson, icons and sizes must be valid, and the file must be under 40,000 bytes). A bad file stops the publish with the lesson named.
- Lessons without `visual.json` work as before. The website only lists lessons that have one.
- Publishing needs migration `0011_visual_lessons.sql` (adds `lessons.visual` and the `visual_progress` table).
- Adding a visual for the first time does not mark the lesson "Updated" for learners who already finished it. Changing an existing visual does.

## Publish

```bash
npm run courses:check   # preview: counts of steps, questions and code files
npm run courses:push    # upload
```

Copy an existing lesson to start. Do not reformat files in `courses/` (Prettier ignores that folder on purpose).

## Reordering lessons of a course that already has learners

Progress is saved by lesson number, so renumbering lessons changes what old rows mean. When the AI Harness course moved Skills before Production, the old lesson 11 (Production) became 13, old 12 (Skills) became 11 and old 13 (Skills in Practice) became 12. If you have real learners, shift their rows once, in the SQL editor, after `npm run courses:push`:

```sql
update progress set lesson = case lesson when 11 then 13 when 12 then 11 when 13 then 12 else lesson end
  where course_id = (select id from courses where slug = 'ai-harness-engineering');
update lesson_state set lesson = case lesson when 11 then 13 when 12 then 11 when 13 then 12 else lesson end
  where course_id = (select id from courses where slug = 'ai-harness-engineering');
```

If a primary key on (user, course, lesson) complains, run it inside a transaction after deleting rows for lessons 11 to 13 you do not need.

### Later change: Production moved to the end (lessons 13 to 16)

Hooks, Self-Checking and Streaming now come before Production: old 14 (Hooks) is 13, old 15 (Self-Checking) is 14, old 16 (Streaming) is 15, and old 13 (Production) is 16. The code of each lesson was rebuilt so that it only has what the lessons before it taught. If you have real learners, run this once on the live database (it is safe to run in one go, because foreign keys are checked at the end), right after `npm run courses:push`:

```sql
PRAGMA defer_foreign_keys = true;
UPDATE progress SET lesson = lesson + 100 WHERE course_id = 'ai-harness-engineering' AND lesson BETWEEN 13 AND 16;
UPDATE progress SET lesson = CASE lesson WHEN 113 THEN 16 WHEN 114 THEN 13 WHEN 115 THEN 14 WHEN 116 THEN 15 END WHERE course_id = 'ai-harness-engineering' AND lesson > 100;
UPDATE lesson_state SET lesson = lesson + 100 WHERE course_id = 'ai-harness-engineering' AND lesson BETWEEN 13 AND 16;
UPDATE lesson_state SET lesson = CASE lesson WHEN 113 THEN 16 WHEN 114 THEN 13 WHEN 115 THEN 14 WHEN 116 THEN 15 END WHERE course_id = 'ai-harness-engineering' AND lesson > 100;
```

The two steps (add 100, then map) avoid a clash on the primary key while the numbers swap places.

## Moving an existing install to 1-based lesson numbers

The introduction used to be lesson 0. It is now lesson 1 and every lesson moved up by one (`lesson-00-introduction` became `lesson-01-introduction`, and so on, in both courses). Progress is saved by lesson number, so the database must move too. Do these once, **in this order**:

1. `npm run db:migrate`: applies `migrations/0007_lessons_start_at_1.sql`. It shifts `lessons`, `progress` and `lesson_state` by +1 for every course that still has a lesson 0. No learner loses progress, and no lesson is shown as new or updated because of it.
2. `npm run courses:push`: uploads the renumbered lessons.
3. Deploy the website and functions (the free trial is now lessons 1 and 2).

Do not push the courses before migrating: the push would add lessons 1 to N next to the old 0 to N-1.

### Older changes (the numbers below are the numbers from before the 1-based change)

If you already have learners from the time the introduction was `intro.md`, do these once, in this order:

1. (Not needed on the Cloudflare version: the schema has no `courses.intro` column.)
2. `npm run courses:push` (uploads lesson 0 and the other lessons).
3. Run the equivalent of the old one-time backfill (insert lesson 0 into `progress` for every row of `learner_goals`) with `npx wrangler d1 execute DB --remote --command "INSERT OR IGNORE INTO progress (user_id, course_id, lesson) SELECT user_id, course_id, 0 FROM learner_goals"`. It marks lesson 0 as done for every learner who already saved a goal. Without it, those learners would see lesson 0 as "up next" and their later lessons would show as locked.

## Size limit

Cloudflare D1 accepts about 100 KB per SQL statement, and one lesson is one statement. `npm run courses:check` fails with a clear message if a lesson (text, steps and all code files together) is too big. Today the biggest is about 60 KB.

## A course for the ML & DL Engineer category

Set `"category": "ml-dl-engineer"` in `course.json`. Every lesson needs exactly four steps in `lesson.md` (concept, math, questions, code), with the Google Colab snippet as a fenced code block in step 4 and no `code/` folder. `visual.json` is optional; with a `viz` picture on every step the player draws it with `MlStage.tsx` (see `apps/web/src/features/visual/types.ts`). The MCP address for learners is `/ml-dl-engineer/mcp` (shown on the Account page).
