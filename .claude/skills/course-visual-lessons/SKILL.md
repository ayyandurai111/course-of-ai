---
name: course-visual-lessons
description: Create animated visual lessons (visual.json) for Course of AI courses (rag-systems, ai-harness-engineering, langchain) and build the preview page with sidebar, moving diagram, meters and quiz. Use whenever the user asks to add visual lessons, add more lessons or courses, continue the visual course, or fix a lesson diagram.
---

# Course visual lessons

Each lesson is one `courses/<course>/<lesson>/visual.json`. One shared player shows them all, so only write data.

## Steps
1. First run only: copy `assets/seed/rag-systems/*` into `courses/rag-systems/` (approved lessons 1–8). Do not overwrite existing files.
2. Find lesson folders without `visual.json`. Work in order, at most 5 lessons per round.
3. For each, read its `lesson.md`. Teach the "Step 1" explanation and its details. Read the whole file, not just the start. Teacher notes are instructions, not content.

**Never guess.** Every fact, number, name and example comes from that `lesson.md`. If the lesson does not say it, leave it out. Each step has `src`: a short exact quote from the lesson that supports it.
4. Write `visual.json`, copying the shape of a seed lesson.
5. Run `python <skill>/scripts/build.py <repo> <course>` and fix every error.
6. Show the user the preview, wait for approval, then publish with "Put it on the website and in the database" below.

Order: rag-systems (done, 27 lessons), then ai-harness-engineering, then langchain. Step 1 is for the first run of an empty project only; later runs start at step 2.

## visual.json
- `t` title, `sub` one-line idea, `min` minutes
- `learn`: 3 things the learner gets
- `ml`: 3 meter names
- `N`: boxes `id: [x, y, icon, label, colour]`; x 70–530, y 50–270; colour blue, yel, org, pur or acc2; label up to 11 characters
- `E`: lines `id: [from, to]`
- `S`: 4–6 steps `{t, p, on:[boxes], ed:[lines], pk:[from,to], bub:[box, text, "good"|"bad"|""], m:[3 values], src}`
- `Q`: 2–3 questions `{q, o:[3 options], ok:index, why}`

## Optional detail fields (richer lessons)
- Step: `d` (2-4 sentences shown under "In detail") and `dsrc` (list of exact quotes from lesson.md that support it).
- Step: `deep` = `[{h, p?, li?, ordered?, src:[...]}]`, the full "Go deeper" detail of THAT step (2-4 sections, taken from lesson.md). Preferred over lesson-level `more`, which is only a fallback for lessons not yet converted. Do not repeat `d` inside `deep`.
- The preview player shows each step's `d` (as the lede) and `deep` sections in a "Go deeper" card beside the diagram (same height, scrolls inside), like the website. If no step has `deep`, it falls back to lesson-level `more`; if there is nothing, the card is hidden.
- `terms`: `[{w, d, src}]` key terms. `more`: `[{h, p?, li?, ordered?, src:[...]}]` "Go deeper" sections.
- Same rule as everywhere: every quote must be in lesson.md and every digit shown must appear in lesson.md (`npm run courses:check`).

## Rules that keep lessons good
- Simple English; readers come from many countries.
- Give each diagram a shape that matches its idea (line, branch, hub, loop). Repeating one layout makes lessons feel the same.
- Boxes must not overlap: keep 140 apart sideways or 100 apart up and down.
- The bubble text travels with the dot from `pk[0]` to `pk[1]`; keep it under 40 characters.
- Put the correct quiz answer in different positions.
- No game tab.

## Check the flow before showing it
The script checks quotes, numbers, line direction and unreached boxes. It cannot judge meaning, so also:
1. Write each step as one sentence, "A sends X to B", and compare the order with the lesson.
2. Follow every branch to its end. A path that stops before the answer is a bug.
3. Confirm each quote really supports its step.
Report what you checked and anything you could not confirm.

## Put it on the website and in the database
The preview is for approval. After the user approves, the lessons reach learners through the project's own publish path. Never edit the database by hand and never write SQL for `lessons.visual` yourself.

1. Check migration `0011_visual_lessons.sql` is in `migrations/` (adds `lessons.visual` and `visual_progress`). It must be applied once to each database before the first publish: `npx wrangler d1 migrations apply <db> --remote` (or `--local` for the test database).
2. Run `npm run courses:check`. It repeats the build.py rules in Node (quotes, numbers, icons, 40,000-byte limit) and prints "visual lesson" or "no visual" for every lesson. Fix every error it names.
3. Put the lessons in the database with `npm run courses:push` (needs `npx wrangler login`; add `-- --local` to write only to the local test database). It writes `visual.json` into `lessons.visual` together with the lesson text, and is safe to run again. Do not run it against the real database yourself: tell the user to run it, or run it only when they ask and their login is already set up.
4. Run `npm run test:visual` and `npm run test:web:visual`.
5. Nothing else is needed for a new course: the website lists every lesson that has a visual, serves it only after the same enrollment and free-trial check as the AI teacher (`server/access.ts`), and saves quiz scores in `visual_progress`, never in lesson progress.

## Look and feel
The website page (`apps/web/src/features/visual/visual.css`) and the preview player use the site's colours and font: Plus Jakarta Sans, teal accent `#0b9479`, white cards, light theme only. Box colours in `visual.json` are the names `blue`, `yel`, `org`, `pur`, `acc2` and the player maps them to the site's pastels. Never write hex colours or font names in `visual.json`, and do not add a dark theme.

## Icons
The `icon` code in `N` must be one of: q (question or input), d (documents), r (search or compare), m (AI model), a (answer or result), p (prompt, plan, list), o (embed, connect, tool), g (store, index, cache), lock, timer, trophy, heart, boom, fire, cross (blocked or removed), broken, game, star. Pick by meaning, not looks. Files live in `apps/web/public/visual/icons/`.
