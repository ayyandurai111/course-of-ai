# MCP tools

## AI Engineer (`/developer/mcp`)

Question-led lessons with five stages: Problem, Concept, Code, Break, Wrap. Teaching rules: `server/fiveStage.ts`.

| Tool          | Arguments                             | What it does                                                                 |
| ------------- | ------------------------------------- | ---------------------------------------------------------------------------- |
| `my_courses`  | `brief` (optional)                    | Courses, progress, resume point and the teaching guide                       |
| `roadmap`     | `course`                              | Lessons: done, current, locked                                               |
| `open_lesson` | `course`, `lesson`, `step` (optional) | The current stage                                                            |
| `next_stage`  | `course`, `learner_reply`             | Records the reply, returns the next stage; after stage 5 the lesson is saved |

The server enforces lesson order and stage order (`canAdvanceStage` in `server/gates.ts`) and the free trial (lessons 1 and 2). It cannot check that the reply came from the learner, or that it is right.

## The ML & DL Engineer category (`/ml-dl-engineer/mcp`)

Machine learning, deep learning and the maths inside them. Its own server (`server/mlMcp.ts`) and teaching rules (`server/mlGuide.ts`); same sign-in, plans, free trial (lessons 1 and 2) and progress as the other categories. No project folder, no code files.

Every lesson has exactly four steps, and the four lock phases of `lesson_state` are those steps:

| Step        | Phase        | What the AI teaches                                          |
| ----------- | ------------ | ------------------------------------------------------------ |
| 1 Concept   | `explain`    | every term and idea, with the lesson's data and tables       |
| 2 Math      | `understood` | the formula, every symbol, the worked calculation row by row |
| 3 Questions | `coded`      | the questions one at a time (the right answers stay private) |
| 4 Code      | `verified`   | a snippet for Google Colab, optional to run                  |

Tools: `my_courses`, `roadmap`, `open_lesson`, `next_step(course, learner_reply)`, `finish_and_next(course)`, `more_content`. `next_step` moves to the next step after the learner replied (and a minimum reading time passed, like the other categories). At the questions step it needs the learner's own answers, which are stored (shortened). `finish_and_next` needs no report: the code is optional, so the learner can go straight on.

Lesson files: `lesson.md` must have exactly four `##` steps and the fourth must hold a fenced code block; there is no `code/` folder (`npm run courses:check` refuses anything else). Test: `tests/backend/ml.test.mjs`.

## Question-led lessons (`next_stage`)

A course converted to the question-led format (now `ai-harness-engineering`) uses `my_courses`, `roadmap`, `open_lesson`
and `next_stage`. `next_stage(course, learner_reply)` records the learner's reply and returns the next of five stages:
Problem, Concept, Code, Break, Wrap. After Wrap it saves the lesson and returns the next one. The server releases one
stage at a time (`canAdvanceStage` in `server/gates.ts`), and `get_code`, `unlock_code`, `ship_and_next`, `mark_done`
and `more_code` refuse these lessons. No saved goal is needed. The stage is kept in `lesson_state` (no migration).
