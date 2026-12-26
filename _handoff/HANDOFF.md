# HANDOFF: Course of AI visual lessons (redesign + detailed content)

Paste the "PROMPT TO CONTINUE" section at the bottom into a new chat, together with this project zip.

## 1. What the user asked
The user ("Course of AI" platform) uploaded this project and a screenshot of the visual lesson page ("What is an agent?", AI Harness Engineering, lesson 1) and said it looked unrefined. Request: **make the design professional and make the content more detailed**. Later: **update all lessons**.

## 2. What is DONE

### 2.1 Design (finished, builds, typechecks)
Files in `apps/web/src/features/visual/`:
- `VisualPage.tsx`: top bar with back link, course title and progress bar ("x of y done"); sidebar with check / lock / number markers, quiz score only where useful, one legend line instead of repeated "Opens after the lessons before it"; "Next lesson" call to action.
- `VisualPlayer.tsx`: lesson header (title, subtitle, minutes/steps/questions, "What you will learn"), live state strip over the diagram (a cell is highlighted when its value changed), the diagram, a clickable **step rail** under it, narration + **"In detail"** panel, **"Go deeper"** sections, **"Key terms"**, a note while the quiz is locked, then the quiz (lettered answers). Arrow keys move between steps. Autoplay 5500 ms.
- `IsoDiagram.tsx`: label pills behind labels, inactive nodes dimmed while something is active, zoom in/out/reset buttons, drag hint.
- `visual.css`: full rewrite using only the site tokens (teal accent, peach, Plus Jakarta Sans, light theme only). One raised surface (the lab); everything else is hairlines. Responsive, reduced-motion aware.
- `types.ts`: new OPTIONAL fields (old lessons still render): `Step.d`, `Step.dsrc[]`, `Visual.terms[]`, `Visual.more[]` (`Section {h,p?,li?,ordered?,src[]}`).
- `scripts/lib/visual.mjs` (validator): checks the new fields. Every quote in `dsrc` / `terms[].src` / `more[].src` must appear in `lesson.md` (normalised: lower case, `*` and backticks removed, whitespace collapsed). Every digit string shown in `d`, terms and sections must appear in `lesson.md` (as a whole number).
- `tests/web/visual-e2e.mjs`: only change: step count regex is now `/of (\d+)/i` (label is "Step 1 of 6", not upper case). **The browser e2e could not be run** (no Chromium in the sandbox). Run `npm run test:visual-e2e` (or the project's script) locally.
- `apps/web/package.json` + `package-lock.json`: added `lucide-react@0.468.0`. It was imported but missing, so the build failed before.
- `.claude/skills/course-visual-lessons/SKILL.md`: documents the optional detail fields.
- Not changed: the skill's preview `assets/player.html` still has the old look. Pre-existing: the e2e test expects `svg image` icons but the diagram draws lucide icons (stale test).

Verified: `npm run typecheck -w @course-of-ai/web` 0 errors, `npm run build -w @course-of-ai/web` OK, `npm run test:visual` (backend) passes. **Never seen in a browser**: ask the user to check it with `npm run dev`.

### 2.2 Content (52 of 67 lessons enriched, all validated)
Each enriched lesson got: `d` + `dsrc` for **every** step, 4-6 `terms`, 3-5 `more` sections, and two extra quiz questions (varied correct positions; quiz `why` text must be true to the lesson).

DONE: `ai-harness-engineering` lessons 01-17 (all), `langchain` lessons 01-23 (all), `rag-systems` lessons 01-12.

## 3. What is LEFT (15 lessons, all in `courses/rag-systems/`)
13-follow-up-questions, 14-query-expansion, 15-measure-retrieval, 16-measure-answers, 17-caching-layers, 18-semantic-cache, 19-fresh-caches-and-prompt-caching, 20-rate-limits-cost-and-speed, 21-agentic-rag, 22-facts-tables-and-graphs, 23-images-in-rag, 24-defending-against-poisoned-documents, 25-access-control-and-leaky-caches, 26-ingestion-pipelines, 27-observability-and-capstone.

Then: final full check, run browser e2e locally, regenerate the zip, tell the user.

## 4. Workflow that worked (use it for the rest)
Helper scripts are in `_handoff/enrich/` (they expect the project at `/home/claude/proj`; adjust the `root` path at the top of `apply.py`, `show.py`, `show2.py`, `check_all.mjs`, and `lib.py` if the project is elsewhere; run `npm ci --ignore-scripts` once at the project root).

1. Read 3-4 lessons: `cd _handoff/enrich && python3 show2.py rag-systems/lesson-13-follow-up-questions ...` (prints lesson text without teacher notes/code, then the existing visual steps with their `src`).
2. Write a batch file like `b14.py` (copy the shape of `b13.py`): `from lib import *`, then `run(COURSE, FOLDER, d_list, terms, more, extra_questions)` per lesson, then `finish()`.
   - `D(text, *quotes)` one per step, **same count as the lesson's steps** (the script asserts it). `T(word, definition, src_quote)`. `M(heading, p=None, li=None, src=[...], ordered=False)`. `Q(question, options, ok_index, why)`.
3. `python3 b14.py` prints `enriched N errors M`. Fix every error it names (it says which quote or number failed) and rerun; reruns are safe (idempotent; extra questions are de-duplicated by question text).
4. `finish()` runs the real validator over all lessons. Goal: `enriched 67 errors 0`.

### Rules that kept it passing (and keep it honest)
- **Never invent facts.** Everything must come from the visible text of `lesson.md` (not from "Teacher note" lines, which are instructions for the AI teacher). Paraphrase freely in `d`, but back each claim with an exact quote in `dsrc`.
- Quotes: copy exactly. Watch punctuation: the lesson often has a **colon** where you expect a period (e.g. "...at once:"); end the quote before it. Avoid quotes that cross a markdown link, a table pipe, or a `"` character; cut the quote before/after them. Bold/backticks are fine (stripped).
- Digits: any digit run you write in `d`, `terms`, `more` must appear in `lesson.md`. Prefer words ("four") unless the digits are in the text. Do not write `1st`/`2nd` unless present.
- Do not use quote marks in `src` that the source writes with curly or different quotes.
- Size limit per `visual.json`: 70,000 bytes (currently ~10-12 KB).
- Do NOT add hex colours, fonts or a dark theme to visual data; design lives in CSS only.
- Existing quiz questions are kept; new ones are appended. Correct answer positions should vary.

## 4b. Handy commands
```
npm ci --ignore-scripts
node _handoff/enrich/check_all.mjs          # validate all 67
npm run typecheck -w @course-of-ai/web
npm run build -w @course-of-ai/web
npm run test:visual                         # backend visual tests
npm run dev                                 # look at it in a browser
node scripts/publish-courses.mjs --dry-run  # course upload dry run (also validates)
```

## 5. Things to tell the user at the end
- Design + 67 lessons now have detailed content (once the last 15 are done).
- Could not view it in a browser here: please check `npm run dev` and the e2e test.
- `lucide-react` was missing from package.json (fixed); e2e icon assertion is stale; skill preview `player.html` not restyled.
- Optional next steps: restyle `player.html`; add real images/icons; a "Go deeper" collapse on mobile if it feels long.

## PROMPT TO CONTINUE (paste this in a new chat with the zip)
> I am continuing a job on the attached project (Course of AI). Read `_handoff/HANDOFF.md` first. The page redesign is finished. Content enrichment (step details `d`/`dsrc`, `terms`, `more`, extra quiz questions in each `courses/*/lesson-*/visual.json`) is done for 52 of 67 lessons. Continue with the remaining 15 lessons listed in section 3 (`rag-systems` lessons 13 to 27), in batches of 3-4, using the workflow in section 4 and the helper scripts in `_handoff/enrich/`. Follow the honesty rules (quotes must be exact from `lesson.md`, digits only if present in the lesson). After each batch run `finish()`; at the end run the full checks in 4b, rebuild the zip, and report what changed and what I should verify in the browser.
