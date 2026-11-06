---
name: toc-to-course
description: Turn a table of contents (TOC), syllabus, outline or list of lesson titles into a complete, ready-to-publish course for this course platform (courses/COURSE-ID/ with course.json, and lesson.md, exercise.md and code/ for every lesson). Also writes or improves a single lesson, and validates existing courses before `npm run courses:push`. Use whenever the user gives a TOC, chapter list, syllabus or curriculum and wants a course or lessons created, says "add a new course", "create course from this outline", "write lesson 5", "add a lesson about X", "make this lesson clearer", or "check my course", even if they never say "skill" or "TOC".
---

# TOC to course

Turns a table of contents into a full course in the exact folder format the platform loads (`scripts/lib/read-courses.mjs`). The output is plain files under `courses/`, so the user commits them to GitHub and runs `npm run courses:check`, then `npm run courses:push`.

Two reference files, read when you reach the step that needs them:
- `references/platform-format.md`: layout, loader rules, lesson 1 (introduction), how the AI teacher uses a lesson. Read before writing anything.
- `references/lesson-writing.md`: process, self-check, templates for `lesson.md`, teacher notes, reference code and `exercise.md`. Read before writing any lesson text. It also covers the "write or improve one lesson" request on its own.

Script paths below are from the repo root. If the skill is installed elsewhere (for example uploaded to Claude.ai), use the path where `scripts/` landed.

## Workflow: TOC to course

1. **Get the TOC and the few facts that change the course.** Accept any shape: pasted text, numbered list, headings, an uploaded file. If it is only a topic with no lessons, propose a TOC first (8 to 14 lessons, one new ability each, each needing only earlier lessons) and get a yes before writing. Ask at most one question, and only if you cannot infer it: who the learner is (beginner or not). Pick sensible defaults for the rest and state them in one line.

2. **Save the TOC to a file and scaffold.**
   ```bash
   python .claude/skills/toc-to-course/scripts/scaffold_course.py toc.md --title "Course Title" --slug course-slug --out courses --sort 2
   ```
   - Lessons are numbered from 1. A first TOC item that looks like an introduction becomes lesson 1; otherwise an Introduction is added as lesson 1 (it is where the learner states their goal, and every later lesson is written for that goal). Use `--intro no` only if your first TOC item already is the introduction.
   - Indented bullets under a lesson become its steps. Lessons without bullets get three placeholder steps to rename.
   - Every stub contains `TODO-FILL`, so the validator lists what is left.

3. **Plan the whole course before writing lesson 1.** For each lesson: one-sentence goal, the single new ability ("Your agent can now: ..."), and what the previous lesson's code already provides. If a lesson depends on something taught later, reorder and tell the user what moved and why.

4. **Write the lessons in order**, each complete (lesson.md, exercise.md, code/) per `references/lesson-writing.md`. Order matters because lesson N's code extends lesson N-1's.

5. **Fill `course.json`.** Description: one or two plain sentences on what the learner will have built or can do. Keep `published: false` until the user says go live.

6. **Validate, fix, repeat.**
   ```bash
   python .claude/skills/toc-to-course/scripts/validate_course.py courses/course-slug
   ```
   Errors must reach zero. Read each warning and fix it or know why it is fine. If `node_modules` exists, also run `npm run courses:check`, which uses the real loader.

7. **Deliver.** Leave the files in `courses/<slug>/` (in Claude.ai, also put them in `/mnt/user-data/outputs/` and present them). Reply with: lesson count, assumptions made, and the two publish commands. Say the course is a draft.

## Workflow: one lesson, or checking existing courses

- **One lesson** (add, rewrite, expand a stub, fix validator output): read `references/lesson-writing.md`, read a neighbouring lesson and the previous lesson's `code/`, write only what was asked, then validate. Do not rewrite lessons that already pass.
- **Check a course**: run `validate_course.py` on the course (or on `courses/` for all), explain the findings in plain words, fix what the user asks.

## Rules that prevent the usual failures

- **Never invent facts, versions, prices or API details.** Search for current facts or tell the user they need checking. Stale details are the most common way a lesson goes wrong.
- **Never put a real API key or password in any file.** Use environment variables and say so in the lesson.
- **Folder and file names are load-bearing.** `lesson-<number>-<slug>`, `# Lesson N: Title` matching the folder number, `## Step N: Title` headings. Progress is saved by lesson number, so do not renumber lessons of a course that already has learners without telling the user (see `docs/ADDING_A_COURSE.md`).
- **Do not run Prettier over `courses/`.** The repo ignores that folder on purpose.
- **Match the platform's teacher guide.** It tells the AI teacher that the learner builds one growing project folder (`my-agent`) and never writes code. If the course is not about building an agent, keep the pattern but tell the user that `supabase/functions/mcp/guide.ts` mentions `my-agent` and may need a one-line edit.
