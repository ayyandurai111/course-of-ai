# MCP tools

Server name: `ai-courses`. Address: `https://YOUR-SITE/mcp` (a Cloudflare Pages Function, `server/mcp.ts`). Every call needs `Authorization: Bearer <access token>`: the OAuth access token our own OAuth server (Better Auth, `server/betterAuth.ts`, at `/api/auth`) gives the AI app after the learner signs in and clicks Allow. Data lives in Cloudflare D1 (SQLite); the query layer is `server/db.ts`.

One sign-in works for every course. A learner reaches the courses they own, plus every published course as a **free trial** (lessons 1 and 2 only, see `FREE_TRIAL_LAST_LESSON` in `server/order.ts`). A course the learner may not reach gets the same answer as a course that does not exist. Admins (`ADMIN_EMAILS`) reach every course without an enrollment, **but are locked like everyone else** (see below), so they can test the real flow.

| Tool                 | Inputs                                           | What it does                                                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `list_courses`       | `brief` (optional)                               | Lists the learner's courses with progress, goal, where they stopped (including the lesson phase) and the next lesson, and returns the teaching rules for the AI (`server/guide.ts`). `brief: true` returns a short reminder instead.            |
| `save_goal`          | `course`, `goal`                                 | Saves the agent the learner wants to build (asked in lesson 1). Call again to change it.                                                                                                                                                        |
| `list_lessons`       | `course`                                         | Lists the lessons: done, the one to study next (with the step and phase where the learner stopped), and locked ones.                                                                                                                            |
| `get_lesson`         | `course`, `lesson` (optional), `step` (optional) | Returns one step. With no `lesson` the SERVER picks the lesson (the introduction until a goal is saved, then the first lesson not done) and resumes at the saved step. Subject to the lesson locks. Every reply ends with a `[Gate: ...]` line. |
| `confirm_understood` | `course`, `learner_answer`                       | **New.** Records the learner's own answer to the understanding question at the end of step 1. Opens step 2 and the code.                                                                                                                        |
| `get_lesson_code`    | `course`, `lesson`, `filename` (optional)        | The reference code of a lesson (all files, or one file). Subject to the lesson locks. The reply names the course's project folder (`my-harness`, `my-rag`, else `my-agent`).                                                                    |
| `confirm_run`        | `course`, `learner_report`                       | **New.** Records what the learner saw when they ran the code. Opens the later steps and `save_progress`.                                                                                                                                        |
| `save_progress`      | `course`, `lesson` (optional)                    | Marks the lesson finished. Subject to the lesson locks. The reply names the next lesson.                                                                                                                                                        |

`course` is the course id from `list_courses` (for example `ai-harness-engineering`).

## The order of every lesson, enforced by the server

Prompt text is only a request. The order below is checked by the server on every tool call (`server/gates.ts`, wired in `server/mcp.ts`), so it is the same in Claude Code, Antigravity, Cursor or any other app, and for any model.

1. `get_lesson` step 1: a short explanation, **no code**.
2. The AI asks the ONE understanding question and **stops**. The learner answers. (First stop point.)
3. The AI calls `confirm_understood` with the learner's words, then `get_lesson` step 2, then `get_lesson_code`, and writes the files (once).
4. The AI gives the exact run commands and **stops**. The learner runs them and says what they saw. (Second stop point.)
5. The AI calls `confirm_run` with the learner's words, teaches the later steps, then calls `save_progress`.

Each lesson the learner is on has a **phase**, stored in D1 so it survives a new session:

| Phase        | Meaning                             | How it is reached                                        |
| ------------ | ----------------------------------- | -------------------------------------------------------- |
| `explain`    | Step 1 is being taught              | The start (the clock begins when step 1 is first served) |
| `understood` | The learner answered the question   | `confirm_understood`                                     |
| `coded`      | The code was handed out and written | `get_lesson_code` (needs `understood` and step 2 served) |
| `verified`   | The learner ran it and reported     | `confirm_run`                                            |

### The rules

They apply **only to the learner's current, unfinished lesson**. A finished lesson is review mode: no locks, nothing is written.

| Call                       | Allowed when                                                                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_lesson` step 1        | Always. Going back to a lower step is always allowed.                                                                                         |
| `get_lesson` step 2        | Phase is `understood` or later.                                                                                                               |
| `get_lesson` step 3 and up | Phase is `verified`.                                                                                                                          |
| `get_lesson_code`          | Phase is `understood` or later **and** step 2 was served. Moves `understood` to `coded`. Calling it again (explain a file) changes nothing.   |
| `confirm_understood`       | Phase is `explain`, step 1 was served at least `MIN_EXPLAIN_SECONDS` (20) ago, and the answer has at least `MIN_ANSWER_CHARS` (5) characters. |
| `confirm_run`              | Phase is `coded`, the code was handed out at least `MIN_RUN_SECONDS` (30) ago, and the report has at least `MIN_REPORT_CHARS` (2) characters. |
| `save_progress`            | Phase is `verified` **and** every step was served. Lesson 1 also needs a saved goal, as before.                                               |

The learner's words are cleaned (control and invisible characters removed, spaces tidied) and stored: the answer up to 300 characters (`lesson_state.check_answer`), the report up to 500 (`lesson_state.run_report`). The furthest step served is `lesson_state.max_step`.

Every refusal is an error reply that says in plain English which lock failed, what the AI must do next, and to tell the learner kindly, in their own language, naming lessons and never numbering them. Example: _"Step 2 is locked: the learner has not answered the understanding question yet. Teach step 1, ask the question, WAIT for their reply, then call confirm_understood with their words."_

`get_lesson` replies end with `[Gate: phase=..., next required action=...]`. `list_lessons` and the `Resume:` line of `list_courses` show the phase. A saved step that is further than the phase allows (an old row from before the locks) is brought back to the first open step, so nobody gets stuck. If the database cannot be read, the locks **fail closed**.

What did **not** change: the free-trial limit, the lesson order (a lesson opens when every lesson before it is done), the admin bypass of enrollment, rate limiting, and the OAuth sign-in.

### Settings (Cloudflare Pages variables)

| Variable                   | Meaning                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `GATES`                    | `off` switches **all** locks off (admin debugging). Anything else, or nothing, means on. It is the only switch. |
| `GATE_MIN_EXPLAIN_SECONDS` | Override the 20 seconds for `confirm_understood`. A bad value means the default.                                |
| `GATE_MIN_RUN_SECONDS`     | Override the 30 seconds for `confirm_run`. A bad value means the default.                                       |

With `GATES=off` the server uses only the old columns and behaves as before the locks, and `confirm_understood` / `confirm_run` just answer that there is nothing to confirm.

### Limits

The locks are real, but they have a limit that no server can remove: **the server cannot see the human.** What they guarantee:

- the **order** of the calls (no code before the learner answered, no later step or `save_progress` before the run was reported);
- a **minimum amount of real time** between the steps;
- a **stored record** of the learner's words, so a teacher or an admin can read what was answered and reported.

What they cannot do: stop an AI that **invents** the learner's words and waits out the timers. That AI passes. The record in `lesson_state` makes it visible after the fact, but it is not prevented. The stop points are therefore also described in the teaching rules and in every lesson, so well-behaved models do the right thing, and the server catches the fast, sloppy ones.

## Introduction and the learner's goal

The introduction is **lesson 1**, a normal lesson (`courses/<id>/lesson-01-introduction`; every course starts at lesson 1). The AI teaches it with `get_lesson` through the same locks: step 1 explains and ends with an understanding question, step 2 gives the setup code (the learner runs the setup check and reports), and the last step asks one open question: "What agent do you want to build?" The answer is saved with `save_goal` (3 to 500 characters; calling it again replaces the goal). Lesson 1 itself needs no goal to open. Until a goal is saved, lessons 2 and up answer "The introduction is not done yet", and `save_progress` for lesson 1 is refused. The goal is shown in `list_courses`, in the reply of `get_lesson_code`, on the course card and in the Admin table (table `learner_goals`).

The learner does not write code. `get_lesson_code` returns the **reference code**, a working generic example, and tells the AI to write the learner's own project, for their goal, into the course's project folder, adding to what earlier lessons built. The folder name is per course (`PROJECT_FOLDERS` in `server/guide.ts`): `my-harness` for AI Harness Engineering, `my-rag` for RAG Systems, `my-agent` for any other course.

## Lessons open in order

A lesson is open when every lesson before it is done. Each lesson has one of three states: `done` (always open, for review), the first not-done lesson (`study this next`), and `locked`. The server enforces this in `get_lesson`, `get_lesson_code`, `confirm_understood`, `confirm_run` and `save_progress`. A locked lesson gets an error that names the lesson to finish first. `save_progress` is what unlocks the next lesson. The rule lives in `server/order.ts` and is shared with the website, which shows the progress bar, the "Up next" lesson and the lock icons. Progress is stored in the `progress` table.

## Resume where the learner stopped

Every time `get_lesson` serves a step of an unfinished lesson, the server saves that step and the phase in the `lesson_state` table (one row per learner per lesson; the lock columns come from `migrations/0009_lesson_gates.sql`). In the next session:

- `get_lesson` with no `step` continues from the saved step (never a step that is still locked) and tells the AI to ask whether to continue or start again. `get_lesson` with `step: 1` starts again; this does not undo the phase.
- `list_lessons` shows `stopped at step 2 of 3, phase: coded` on the current lesson, and `list_courses` shows a `Resume:` line with the phase.
- The website shows a "Continue: lesson 3, step 2 of 3" line on the course card.

A saved step is ignored once the lesson is finished.

## Fewer calls per lesson

`list_courses` shows the next lesson, `get_lesson` needs no lesson number, and `save_progress` names the next lesson. Inside a call, the learner's place (lessons, done, goal) is read in one round trip by `loadPosition` in `server/mcp.ts`. Asking for the step the learner is already on writes nothing.

## See them yourself

You need an access token: connect the AI app through its OAuth flow, or use the test login on a local or staging site (`TEST_LOGIN_ENABLED`). With curl (lists the tools):

    curl -s -X POST "https://YOUR-SITE/mcp" \
      -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json, text/event-stream" \
      -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

With curl (calls `list_courses`, so you see which courses this learner can reach and the teaching rules):

    curl -s -X POST "https://YOUR-SITE/mcp" \
      -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json, text/event-stream" \
      -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"list_courses","arguments":{}}}'
