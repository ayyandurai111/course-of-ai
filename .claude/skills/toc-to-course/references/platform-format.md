# Platform course format

Source of truth in the repo: `docs/ADDING_A_COURSE.md` and `scripts/lib/read-courses.mjs`. If they disagree with this file, the repo wins; tell the user.

## Layout

```
courses/<course-id>/                 folder name = course id, a slug: a-z 0-9 and dashes, max 64
├── course.json
├── lesson-01-introduction/          lesson 1, the introduction (courses start at 1, never 0)
└── lesson-02-name/
    ├── lesson.md
    └── code/                        must exist; every file inside is sent to the learner's AI
```

`course.json`: `{ "title": "...", "description": "...", "published": false, "sort": 2 }`.
`published` defaults to false (hidden from the public list). `sort` orders the list, lower first. The public "highlights" on the course page are built automatically from lesson titles, so a clear title matters.

## How the loader reads a lesson

- `lesson.md` is split at every line starting with `## `. Text before the first `##` is the **header** (title line plus `Goal:` line). Each `##` section is one **step**.
- The title is the first line with `# ` removed. Highlights strip a leading `Lesson N:`.
- The lesson number comes from the folder name, not from the title. Keep them equal.
- Every file under `code/` is stored (except `.pyc` and `__pycache__`). The teacher AI fetches them with `get_lesson_code`.
- The loader rewrites `setup_lesson_code` and `show_code` to `get_lesson_code` for the website. Write `get_lesson_code(N)` yourself in new lessons.

## How the AI teacher uses it (why the format looks this way)

The teacher AI teaches **one step at a time**: it calls `get_lesson(course, lesson, step)`, explains the step in its own words, then **waits** for the learner. So each step must make sense alone, end at a natural pause, and carry a `Teacher note:` telling the AI what to do and when to stop. Order of every lesson: teach (step 1 has no code), `get_lesson_code` in step 2 (the last step in a 2-step lesson) and write the code, then `save_progress`, which unlocks the next lesson. There is no exercise file.

The learner never writes code. The AI writes the learner's own project from the reference code in `code/`, adapted to the learner's goal. So reference code is "a working generic example", and anything the learner should try belongs inside the steps.

## Lesson 1 (introduction)

- Last steps ask **one open question**: what do you want to build? The teacher note must say to ask it once, wait, say the goal back in one sentence, then call `save_goal(course, goal)`.
- Lessons 2+ stay locked until the goal is saved and lesson 1 is finished. `save_progress` for lesson 1 is refused without a goal.
- Do not offer a menu of project types. Menus narrow what learners think they can ask for.
- Lesson numbers must run 1, 2, 3 ... with no gap, and lesson 1 is always the introduction.

## Publishing

```bash
npm run courses:check   # dry run, no keys needed: counts of steps and code files
npm run courses:push    # upload (needs .env keys)
npm run courses:sql     # write SQL to paste into the Supabase SQL editor
```
