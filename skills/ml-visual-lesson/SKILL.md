---
name: ml-visual-lesson
description: Write visual lessons (lesson.md + visual.json) for the ML & DL Engineer category of Course of AI (ML, deep learning, transformers, and the math inside them). Use whenever the user asks to write, rewrite, review or extend a lesson or course for ML, DL, LLM or maths topics, mentions the `ml-dl-engineer` category, or says "visual lesson" or "MCP lesson" for these courses. Covers the approved lesson order (concept first, formula after, symbol explanation last), the symbol-explanation rules, example rules, terminology, and the visual.json limits. Covers both the visual lesson and the MCP lesson content format (4 steps, ending with a Colab code snippet).
---

# ML visual lesson writer

Writes one visual lesson for the `ml-dl-engineer` category (courses `ml-foundations`, `ml-algorithms-data`, `ml-unsupervised-rl`, `dl-foundations`, `transformers-llm-genai`). The user approved the format below on a sample lesson (Loss / MSE). Follow it exactly. A full worked example is in `assets/example-loss-mse/` (`lesson.md` and `visual.json`, both pass the project's `checkVisual`). Read it before writing the first lesson of a session.

Scope: the **visual lesson** (main sections below) and the **MCP lesson content** (last section). How the AI teacher conducts an MCP lesson (what it asks, where it stops, server locks) is still not designed.

## Who the learner is and how to talk to them

- Teach 100% from zero, as if to a small child: simple words, one idea at a time, nothing assumed.
- The examples must still be **adult and professional**. Use house prices, sales, temperature, salaries, delivery times, exam marks, sensor readings. Never use fruit, vegetables, sweets, toys or "you have 5 mangoes" arithmetic.
- Do not explain what every schoolchild already knows (what minus means, how to subtract, what a plus sign is). Explain only what a typical developer would not know.
- Write everything in simple English: lesson text, titles, questions, picture labels and code comments. No other language.
- Use technical names. Never leave "y" or "Σ" explained only in everyday words: say `y = actual value`.
- No empty praise, no filler. No code at all in visual lessons (code belongs to the MCP lessons, in Google Colab, later).

## Approved lesson order (the visual steps)

This is the order of the visual steps and of the parts inside `lesson.md` steps 1 and 2.

The main teaching is the ML **concept**. The formula comes after, and the symbol explanation comes last.

1. **Concept steps** (several): what it is, why it exists, how it works, always with one small running example (3 to 5 numbers). Cover the basics in detail: for example, in a lesson on fitting, explain what a model is, what fit means, what overfit means before any formula.
2. **Where it is used** (one step).
3. **Worked calculation** (one or more steps): the lesson's own data, every row, every operation.
4. **Formula** (one step): the formula written once, plus one line on how to read it. Say that learners who already know the formula can move on.
5. **Formula explanation** (last step, mandatory, for those who need it): one line per symbol. See the next section.
6. **Quiz**: 3 questions, one right answer each.

If the lesson's math level (from the placement document) is None, skip steps 3 to 5. For Light, a counting or averaging line is enough. For High, split the symbol layer across more steps and work every number out.

## Pictures and detailed math

The user approved this on the Overfitting demo (`assets/example-overfitting-visual.json`). Read `references/diagrams-and-math.md` before writing any lesson.

- Concept steps come first and each has a picture of the idea itself (data points, a line that moves to fit, a curve that memorises), not only boxes with numbers.
- The math is separate, after the concept, and very detailed: worked-calculation steps with every row and every operation written out, then the formula, then the symbol explanation.
- "Go deeper" of every math step carries the math too, in full.

## The symbol layer (always present when there is a formula)

Format, one line per symbol:

```
- **y** = actual value. The true value. For house 1, y = 30
- **Σ** = summation. Add up all the values that follow. Σ (yᵢ − ŷᵢ)² = 4 + 9 + 1 = 14
```

Rules:

- `symbol = ONE technical name.` Exactly one. Never a list of synonyms like "Actual value, Ground truth, Target, Label", and never labels such as "Name:" or "Technical name:".
- Then what it does, in plain English.
- Then a real example with the lesson's own numbers.
- Say how to read a Greek letter once, in brackets (sigma, y-hat).
- Every symbol of the formula gets a line, including n, i, 1/n and squares. Do not assume anyone knows Σ.
- A symbol that came in an earlier lesson and appears again gets a one-line reminder, not a full re-teach.
- Never give an analogy to programming ("for a developer this is a for loop"). The user rejected it: show the number example only.
- End with how the whole formula reads, in steps.
- Synonyms (ground truth, target, label) appear once, in the concept step where the idea is first introduced, then the lesson uses one word only. Course-wide terms: `references/terms.md`.

## Running example

- One small dataset for the whole lesson (3 to 5 values), reused in every step.
- In the worked-calculation steps write out every operation for every row. Do not skip rows with "…" in Go deeper. Still do not explain what subtraction or multiplication is.
- A second model or case for comparison is good when the lesson is about "which is better".
- All numbers shown in a step title, sentence or bubble must also appear in `lesson.md` (the validator checks).

## Files and where they go

```
courses/<course-id>/lesson-NN-<slug>/lesson.md
courses/<course-id>/lesson-NN-<slug>/visual.json
```

`NN` is two digits, numbering from 01 with no gaps (the importer refuses gaps). `lesson.md` starts with `# Lesson N: <title>`, then `Goal:` and `Module:` lines, then `## Step N: <title>` headings (at least 2). The course also needs `course.json`; the category needs an entry in `courses/categories.json` (`id: ml-dl-engineer`).

`lesson.md` is the master text for BOTH the MCP lesson and the visual lesson (the importer reads one file). It has **exactly four `##` steps** and no `code/` folder: `## Step 1: Concept`, `## Step 2: Math`, `## Step 3: Questions and Answers`, `## Step 4: Code (Google Colab)`. Inside steps 1 and 2 use `###` headings for the parts (the importer only splits on `##`). Step 4 holds the Colab snippet as a fenced code block; `npm run courses:check` refuses a lesson with another number of steps, no code block, or a `code/` folder. Write `lesson.md` first, then build `visual.json` from it: the visual steps are finer (about ten) and every `src` quotes a sentence from `lesson.md`, wherever it is. `visual.json` limits, the box layout, the per-step pictures (`viz`) and the checks are in `references/visual-json.md`. Read it before writing the JSON.

## Workflow

1. Look up the lesson in the placement document (course, position, math level, math idea, free or not). Lessons 1 and 2 of each course are free.
2. Write `lesson.md`.
3. Write `visual.json` (one visual step per concept step, then where-used, formula, symbols).
4. Run `npm run courses:check`. Fix every message it prints. The usual failures are in `references/visual-json.md`.
5. If no browser is available, say plainly that the look in the player was not checked.
6. Reread against the checklist below.

## Checklist before handing over

- Every step has a `viz` picture;
- Every concept step has a picture of the idea; worked calculation is complete and also in Go deeper.
- Concept first; formula and symbol explanation last; symbol layer present when there is a formula.
- Every symbol has one technical name, a meaning, and a number example.
- No fruit, vegetable or toy examples; no schoolchild arithmetic explanations; no developer analogies.
- No code in the lesson.
- Same terms as `references/terms.md`.
- `npm run courses:check` passes.

## MCP lessons: content format (4 steps)

Approved on the Overfitting MCP demo: `assets/example-overfitting-mcp.md`. An MCP lesson teaches the **same content, with the same rules** as the visual lesson (same running example, same numbers, same terms, same one-name-per-symbol lines, no fruit examples, no schoolchild arithmetic). It has no pictures, so small tables and short words do that job. It has exactly four steps:

1. **Concept.** Everything about the idea in one step, each term with its own short paragraph. For fitting: what a model is, what fit is, what underfit, good fit and overfit are, then how they came out on the lesson's data (one table), where it is used and how to decide what to do.
2. **Math.** One step, in this order: the formula, the symbol explanation (one line per symbol, deep), then the worked calculation with every row and every operation. Mandatory, but after the concept.
3. **Questions and answers.** Three questions, each with options, the right answer and a one-line reason.
4. **Code.** One self-contained snippet, never a file, to paste into a Google Colab cell. Say it is optional: run it, or go straight to the next lesson. Do not print its output in the lesson. The snippet must use the lesson's own data and give the same numbers as the lesson. Run it before handing it over, round predictions the same way as the worked calculation, and keep it short with English comments on the key lines. Use libraries Colab already has (numpy, scikit-learn, matplotlib, PyTorch). Never ask for a local install, a local file or a GPU.

Rules that differ from the visual lesson: code appears in the lesson only in step 4 (the visual player shows none); the math symbols are explained exactly the same way.

The server is built: `server/mlMcp.ts` (tools `my_courses`, `roadmap`, `open_lesson`, `next_step`, `finish_and_next`, `more_content`), the teaching rules in `server/mlGuide.ts`, the MCP address `/ml-dl-engineer/mcp`. The four lock phases are the four steps (explain, understood, coded, verified); the code step is optional for the learner, so no report is asked. If the user wants a different conversation flow, change those two files and keep `tests/backend/ml.test.mjs` passing.
