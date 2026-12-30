---
name: ai-engineer-lesson-redesign
description: Redesign the AI Engineer category (category key "developer") of Course of AI into the question-led Problem, Concept, Code, Break, Wrap format, including lessons, teacher notes, MCP instructions, tools and visual quotes, then clean up unneeded files. Use whenever the user asks to convert, rewrite or redesign an AI Engineer lesson or course, or to change the developer MCP teaching flow.
---

# AI Engineer lesson redesign

Goal: the learner does the thinking and finishes a lesson in about 12 minutes. Call the category "AI Engineer" in all user-facing text; "developer" is only the code key and URL.

## Lesson format

| Stage | AI does | Learner does |
|---|---|---|
| 1. Problem | Short story, no solution yet | Guess: "what would you do?" |
| 2. Concept | Gives the solution, linked to their guess | Choose: one A-D question |
| 3. Code | Gives short runnable Python in chat | Predict the output, then run it |
| 4. Break | Shows the second problem of this concept (e.g. loop never stops) | Fix it by writing 1-3 lines |
| 5. Wrap | Teaser for next lesson | Explain "why" in one line |

- Do not show a solution before the learner has felt the problem.
- At most two problems per lesson. Move anything else to another lesson.
- One question per message.
- Wrong answer: one hint and a different question. Wrong again: give the answer kindly and go on.
- If the learner says "just tell me", tell them.
- Python syntax is assumed known. Explain the concept briefly, then go deeper only on request.
- The learner writes the fix. Even inside a coding agent, the AI must not create or edit the learner's files.
- Claude and ChatGPT are "Recommended". Keep every other supported app.

## Work order

One course at a time. Convert every lesson of the course in one run, without stopping for approval between lessons. Test each lesson's code and fix errors as you go. The user deploys and tests once, at the end.

1. Server (once, before the first course): `server/guide.ts`, `server/mcp.ts`, `server/toolMeta.ts`, `server/gates.ts`, `server/order.ts`, plus a migration if the stage must be stored. Unconverted courses must keep working until they are converted.
2. For each lesson: read its `lesson.md` (and only the code files you need), keep the facts, rewrite into the format with a teacher note per stage (question, hint, answer). Add no facts that are not in the old lesson unless you verify them.
3. Run every new code sample. Include the expected output.
4. Update `visual.json`: every `src` and `dsrc` quote and every digit must still appear in `lesson.md`. Follow the `course-visual-lessons` skill.
5. Run `npm run courses:check`, `npm run test:backend`, `npm run typecheck`, `npm run lint`, and fix what fails.
6. Report once: lessons converted, check results, and anything still failing. If the session ends early, say which lessons are done so the next session can continue.

## Cleanup after a course is complete

Only when ALL lessons of that course are converted, the checks pass and the user has tried the course:

1. Find files that nothing uses any more: that course's old `code/` folders, tests that only test those folders, leftover drafts. Search the repository for each path first (`scripts/publish-courses.mjs` and `server/mcp.ts` read `code/`).
2. Show the user the list and wait for a clear yes.
3. Delete only the listed files, in a separate commit so it can be undone.
4. Run the checks again.

Never delete `course.json`, `lesson.md`, `visual.json`, migrations, or anything another course still uses. If unsure, keep it and ask.
