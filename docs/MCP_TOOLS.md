# MCP tools

Server name: `ai-courses`. Address: `https://YOUR-SITE/<category>/mcp`, for example `https://YOUR-SITE/developer/mcp` (a Cloudflare Pages Function, `server/mcp.ts`). Each course category has its own address and shows only the courses of that category. The old `https://YOUR-SITE/mcp` still works and means `developer`. Every call needs `Authorization: Bearer <access token>`: the OAuth access token our own OAuth server (Better Auth, `server/betterAuth.ts`, at `/api/auth`) gives the AI app after the learner signs in and clicks Allow. Data lives in Cloudflare D1 (SQLite); the query layer is `server/db.ts`.

One sign-in works for every course. A learner reaches the courses they own, plus every published course as a **free trial** (lessons 1 and 2 only, see `FREE_TRIAL_LAST_LESSON` in `server/order.ts`). A course the learner may not reach gets the same answer as a course that does not exist. Admins (`ADMIN_EMAILS`) reach every course without an enrollment, **but are locked like everyone else** (see below), so they can test the real flow.

| Tool              | Inputs                                                  | What it does                                                                                                                                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `my_courses`      | `brief` (optional)                                      | Lists the learner's courses with progress, goal, where they stopped (including the lesson phase) and the next lesson, and returns the teaching rules for the AI (`server/guide.ts`). `brief: true` returns a short reminder instead.                                                           |
| `set_dream_agent` | `course`, `goal`                                        | Saves the agent the learner wants to build (asked in lesson 1). Call again to change it.                                                                                                                                                                                                       |
| `roadmap`         | `course`                                                | Lists the lessons: done, the one to study next (with the step and phase where the learner stopped), and locked ones.                                                                                                                                                                           |
| `open_lesson`     | `course`, `lesson` (optional), `step` (optional)        | Returns one step. With no `lesson` the SERVER picks the lesson (the introduction until a goal is saved, then the first lesson not done) and resumes at the saved step. Subject to the lesson locks. Every reply ends with a `[Gate: ...]` line.                                                |
| `ask_question`    | `course`, `learner_reply`                               | **New.** Hands out the ONE understanding question, which `open_lesson` step 1 keeps back. Needs the learner's reply to the explanation (and a short wait).                                                                                                                                     |
| `check_answer`    | `course`, `learner_answer`                              | **New.** Records the learner's own answer to the understanding question at the end of step 1. Opens step 2 and the code.                                                                                                                                                                       |
| `get_code`        | `course`, `lesson`, `filename` (optional)               | The reference code of a lesson (all files, or one file). Subject to the lesson locks. The reply names the course's project folder (`my-harness`, `my-rag`, else `my-agent`).                                                                                                                   |
| `check_run`       | `course`, `learner_report`                              | **New.** Records what the learner saw when they ran the code. Opens the later steps and `mark_done`.                                                                                                                                                                                           |
| `mark_done`       | `course`, `lesson` (optional)                           | Marks the lesson finished. Subject to the lesson locks. The reply names the next lesson.                                                                                                                                                                                                       |
| `unlock_code`     | `course`, `learner_answer`                              | **Fast flow.** `check_answer` + step 2 + `get_code` + the test steps, in one reply (in parts if long). Same locks and clock as the single tools.                                                                                                                                               |
| `more_code`       | `course`, `part`, `lesson` (optional)                   | **Fast flow.** The next part of an `unlock_code` reply that said "Part 1 of N". Only after `unlock_code`.                                                                                                                                                                                      |
| `ship_and_next`   | `course`, `learner_report`, `goal` (optional)           | **Fast flow.** `check_run` + `set_dream_agent` (if `goal`) + `mark_done` + the first step of the NEXT lesson, in one reply. Same locks and clock as the single tools.                                                                                                                          |
| `check_project`   | `course`, `lesson` (optional), `found_files` (optional) | **Coming back.** Compares the file NAMES the AI saw in the learner's project folder with the lesson's reference files and says "all there, carry on" or names what is missing. Call it ONCE per returning session. Changes nothing. Same locks and free-trial limit as the other lesson tools. |

`course` is the course id from `my_courses` (for example `ai-harness-engineering`).

## Tool names (renamed)

The tools got names that say what the learner is doing. Old name, new name:

| Old                  | New               |
| -------------------- | ----------------- |
| `list_courses`       | `my_courses`      |
| `list_lessons`       | `roadmap`         |
| `save_goal`          | `set_dream_agent` |
| `get_lesson`         | `open_lesson`     |
| `get_lesson_code`    | `get_code`        |
| `confirm_understood` | `check_answer`    |
| `confirm_run`        | `check_run`       |
| `save_progress`      | `mark_done`       |
| `answer_and_code`    | `unlock_code`     |
| `get_code_part`      | `more_code`       |
| `report_and_next`    | `ship_and_next`   |

The old names are gone (no aliases, so an AI app never sees two tools that do the same). An AI app that cached the old list must reconnect once.

## The order of every lesson, enforced by the server

Prompt text is only a request. The order below is checked by the server on every tool call (`server/gates.ts`, wired in `server/mcp.ts`), so it is the same in Claude Code, Antigravity, Cursor or any other app, and for any model.

1. `open_lesson` step 1: the **explanation only**: no code and no question. The AI explains it and has nothing more to call. (First stop point: the learner reads and replies.)
2. `ask_question` with the learner's reply: the server hands out the ONE understanding question (the last section of step 1, kept back until now). The AI asks it. (Second stop point: the learner answers.)
3. The AI calls `check_answer` with the learner's words, then `open_lesson` step 2, then `get_code`, and writes the files (once).
4. The AI gives the exact run commands and **stops**. The learner runs them and says what they saw. (Third stop point.)
5. The AI calls `check_run` with the learner's words, teaches the later steps, then calls `mark_done`.

The AI is not told to "wait" at the first two stops: the next piece simply does not exist until the learner has spoken. (Every lesson's step 1 ends with a "Before ..." section that holds the question; the server splits it off. A step 1 without such a section is served whole.)

Each lesson the learner is on has a **phase**, stored in D1 so it survives a new session:

| Phase        | Meaning                                                                                                 | How it is reached                                        |
| ------------ | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `explain`    | Step 1 is being taught: first the explanation, then (after `ask_question`, `asked_at` set) the question | The start (the clock begins when step 1 is first served) |
| `understood` | The learner answered the question                                                                       | `check_answer`                                           |
| `coded`      | The code was handed out and written                                                                     | `get_code` (needs `understood` and step 2 served)        |
| `verified`   | The learner ran it and reported                                                                         | `check_run`                                              |

### The rules

They apply **only to the learner's current, unfinished lesson**. A finished lesson is review mode: no locks, nothing is written.

| Call                        | Allowed when                                                                                                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `open_lesson` step 1        | Always. Going back to a lower step is always allowed.                                                                                                                                                                    |
| `open_lesson` step 2        | Phase is `understood` or later.                                                                                                                                                                                          |
| `open_lesson` step 3 and up | Phase is `verified`.                                                                                                                                                                                                     |
| `get_code`                  | Phase is `understood` or later **and** step 2 was served. Moves `understood` to `coded`. Calling it again (explain a file) changes nothing.                                                                              |
| `ask_question`              | Phase is `explain`, the explanation was served at least `MIN_EXPLAIN_SECONDS` (20) ago, and the learner's reply has at least `MIN_ASK_CHARS` (2) characters. Asking again returns the same question and keeps the clock. |
| `check_answer`              | Phase is `explain`, the question was handed out (`asked_at`) at least half of `MIN_EXPLAIN_SECONDS` (10) ago, and the answer has at least `MIN_ANSWER_CHARS` (5) characters.                                             |
| `check_run`                 | Phase is `coded`, the code was handed out at least `MIN_RUN_SECONDS` (30) ago, and the report has at least `MIN_REPORT_CHARS` (2) characters.                                                                            |
| `mark_done`                 | Phase is `verified` **and** every step was served. Lesson 1 also needs a saved goal, as before.                                                                                                                          |

The learner's words are cleaned (control and invisible characters removed, spaces tidied) and stored: the answer up to 300 characters (`lesson_state.check_answer`), the report up to 500 (`lesson_state.run_report`). The furthest step served is `lesson_state.max_step`.

Every refusal is an error reply that says in plain English which lock failed, what the AI must do next, and to tell the learner kindly, in their own language, naming lessons and never numbering them. Example: _"Step 2 is locked: the learner has not answered the understanding question yet. Teach step 1, ask the question, WAIT for their reply, then call check_answer with their words."_

`open_lesson` replies end with `[Gate: phase=..., next required action=...]`. `roadmap` and the `Resume:` line of `my_courses` show the phase. A saved step that is further than the phase allows (an old row from before the locks) is brought back to the first open step, so nobody gets stuck. If the database cannot be read, the locks **fail closed**.

What did **not** change: the free-trial limit, the lesson order (a lesson opens when every lesson before it is done), the admin bypass of enrollment, rate limiting, and the OAuth sign-in.

### Settings (Cloudflare Pages variables)

| Variable                   | Meaning                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `GATES`                    | `off` switches **all** locks off (admin debugging). Anything else, or nothing, means on. It is the only switch. |
| `GATE_MIN_EXPLAIN_SECONDS` | Override the 20 seconds for `check_answer`. A bad value means the default.                                      |
| `GATE_MIN_RUN_SECONDS`     | Override the 30 seconds for `check_run`. A bad value means the default.                                         |

With `GATES=off` the server uses only the old columns and behaves as before the locks, and `check_answer` / `check_run` just answer that there is nothing to confirm.

### Limits

The locks are real, but they have a limit that no server can remove: **the server cannot see the human.** What they guarantee:

- the **order** of the calls (no code before the learner answered, no later step or `mark_done` before the run was reported);
- a **minimum amount of real time** between the steps;
- a **stored record** of the learner's words, so a teacher or an admin can read what was answered and reported.

What they cannot do: stop an AI that **invents** the learner's words and waits out the timers. That AI passes. The record in `lesson_state` makes it visible after the fact, but it is not prevented. The stop points are therefore also described in the teaching rules and in every lesson, so well-behaved models do the right thing, and the server catches the fast, sloppy ones.

## Introduction and the learner's goal

The introduction is **lesson 1**, a normal lesson (`courses/<id>/lesson-01-introduction`; every course starts at lesson 1). The AI teaches it with `open_lesson` through the same locks: step 1 explains and ends with an understanding question, step 2 gives the setup code (the learner runs the setup check and reports), and the last step asks one open question: "What agent do you want to build?" The answer is saved with `set_dream_agent` (3 to 500 characters; calling it again replaces the goal). Lesson 1 itself needs no goal to open. Until a goal is saved, lessons 2 and up answer "The introduction is not done yet", and `mark_done` for lesson 1 is refused. The goal is shown in `my_courses`, in the reply of `get_code`, on the course card and in the Admin table (table `learner_goals`).

The learner does not write code. `get_code` returns the **reference code**, a working generic example, and tells the AI to write the learner's own project, for their goal, into the course's project folder, adding to what earlier lessons built. The folder name is per course (`PROJECT_FOLDERS` in `server/guide.ts`): `my-harness` for AI Harness Engineering, `my-rag` for RAG Systems, `my-agent` for any other course.

## Lessons open in order

A lesson is open when every lesson before it is done. Each lesson has one of three states: `done` (always open, for review), the first not-done lesson (`study this next`), and `locked`. The server enforces this in `open_lesson`, `get_code`, `check_answer`, `check_run` and `mark_done`. A locked lesson gets an error that names the lesson to finish first. `mark_done` is what unlocks the next lesson. The rule lives in `server/order.ts` and is shared with the website, which shows the progress bar, the "Up next" lesson and the lock icons. Progress is stored in the `progress` table.

## Resume where the learner stopped

Every time `open_lesson` serves a step of an unfinished lesson, the server saves that step and the phase in the `lesson_state` table (one row per learner per lesson; the lock columns come from `migrations/0009_lesson_gates.sql` and `asked_at` from `migrations/0010_question_asked.sql`). In the next session:

- `open_lesson` with no `step` continues from the saved step (never a step that is still locked) and tells the AI to ask whether to continue or start again. `open_lesson` with `step: 1` starts again; this does not undo the phase.
- `roadmap` shows `stopped at step 2 of 3, phase: coded` on the current lesson, and `my_courses` shows a `Resume:` line with the phase.
- The website shows a "Continue: lesson 3, step 2 of 3" line on the course card.

A saved step is ignored once the lesson is finished.

## Coming back with a new AI app: `check_project`

Progress lives in the database, so a learner can stop in one AI app and carry on in another (same Google account, so the same learner). What the server cannot see is the learner's **computer**: the project folder (`my-harness`, `my-rag` or `my-agent`). A new AI app used to check the files by calling `get_code` once per file. `check_project` replaces that with one call:

1. `my_courses` shows a `Project folder:` line for a learner who finished or started a lesson. It tells the AI to look at the folder with its own file tools and call `check_project` once before `open_lesson`.
2. The AI sends `found_files`: the file paths it saw (names only). If it cannot read the folder, it asks the learner to paste `dir` / `ls -R`.
3. The server picks the lesson (the one whose code was written last: the lesson in progress if its code was already handed out, else the last finished one; the AI may pass `lesson`) and compares **names**. Reference code is cumulative, so the file list of lesson N already holds the files of lessons 1 to N, and a file a later lesson removed is not asked for. Extra files are ignored. Paths are compared without case, with `/` or `\\`, and with or without a folder in front.
4. The reply is one of: all there, carry on with `open_lesson` and never use `get_code` to compare; a few missing, named, repair them one by one with `get_code(course, lesson, filename)` after looking for a renamed file; many missing (more than 8), one `get_code(..., full: true)` and write only what is missing. Never overwrite the learner's files.

Names only, never content: the AI fits every file to the learner's own goal, so the content is never the same as the reference. The server also cannot be sure the AI sent the true list. The tool is a help for the AI, not a proof. It writes nothing and hands out no file names of a lesson the learner has not reached (lock) or of a paid lesson on the free trial.

Code: `server/projectCheck.ts` (the comparison, no imports) and the `check_project` tool in `server/mcp.ts`. Tests: `tests/backend/project-check.test.mjs` and the `check_project` tests in `tests/backend/functions.test.mjs`.

## The fast flow: two calls per lesson

The single tools above need 7 to 9 calls per lesson. The three fast-flow tools run the same single tools one after the other inside ONE call (`unlock_code` and `ship_and_next` call the handlers of `check_answer`, `get_code`, `check_run`, `set_dream_agent` and `mark_done` in `server/mcp.ts`), so **every lock, every clock and every stored word is the same**. The single tools stay, as the fallback.

| Learner sees                                          | Call                                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| Session start                                         | `my_courses` (once), `open_lesson` (the first lesson of the session only) |
| Step 1, the question, **STOP 1**, the learner answers | -                                                                         |
| Step 2, the files, the run commands, **STOP 2**       | `unlock_code` (and `more_code` for each further part of a long reply)     |
| The tests, then the lesson is finished                | `ship_and_next` (its reply already holds the next lesson's step 1)        |

**The code is still handed out only after the learner's answer.** `unlock_code` refuses a missing, too short or too early answer exactly as `check_answer` does, and a refusal contains no step 2 and no code. A repeated `unlock_code` (the first reply was lost) works again and keeps the first answer. `ship_and_next` refuses with the same rules as `check_run` and `mark_done`; a refusal changes nothing, and a retry after a refusal at the last stage does not ask for the run again. The test steps ("Break it", "Guess") now arrive with the code, at the end of the reply, and the AI is told to teach them only after the learner has run the code; the server counts them as served (the learner's run report and the clock still decide whether the lesson can finish).

**Why replies are cut into parts.** AI apps cut long MCP replies: Claude Code warns at 10 000 tokens and stops at 25 000 (`MAX_MCP_OUTPUT_TOKENS`), Codex keeps only the two ends of a long reply (about 40 000 bytes by default, `tool_output_token_limit`), and Copilot CLI has been reported to cut at 10 KB. A cut in the middle can remove the STOP lines. So no reply is longer than `MAX_REPLY_CHARS` (8 500 characters, `server/paging.ts`, which stays under 10 KB even for a goal written in a script that needs 3 bytes a character); a longer text comes as "Part 1 of N" and the AI asks for the rest with `more_code`. The split is deterministic, so a part can be asked again. The next lesson's first step is put into the `ship_and_next` reply only when the two together are at most `MAX_JOINED_CHARS` (9 500); otherwise the AI calls `open_lesson` as before (the clock of the understanding question then starts when that step is really served).

**Measured on the real courses** (`tests/backend/fastflow.test.mjs`, 44 lessons of both courses): 2 calls for 17 lessons, 3 for 21, 4 for 5 and 5 for 1, an average of 2.77 per lesson, against 7 to 9 before. The same test checks that no reply of any lesson is longer than the limit.

**What this does not change:** the server still cannot see the human (see "Limits"). Cursor, Antigravity and VS Code Copilot were not tested for their own reply limit; the replies are kept under the smallest limit found, so they should be safe, but check once with a real lesson in each app.

## Fewer calls per lesson

`my_courses` shows the next lesson, `open_lesson` needs no lesson number, and `mark_done` names the next lesson. Inside a call, the learner's place (lessons, done, goal) is read in one round trip by `loadPosition` in `server/mcp.ts`. Asking for the step the learner is already on writes nothing.

## See them yourself

You need an access token: connect the AI app through its OAuth flow. With curl (lists the tools):

    curl -s -X POST "https://YOUR-SITE/developer/mcp" \
      -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json, text/event-stream" \
      -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

With curl (calls `my_courses`, so you see which courses this learner can reach and the teaching rules):

    curl -s -X POST "https://YOUR-SITE/developer/mcp" \
      -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json, text/event-stream" \
      -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"my_courses","arguments":{}}}'

## A learner who comes back after a break (a new session)

The AI keeps nothing between sessions: progress lives on the server, the files on the learner's computer. So:

- `my_courses` shows `Resume: lesson N, step S of T, phase: P` (or `Next lesson`) and, once there is real progress, the project folder to check.
- The full rules and the short `brief` reminder both carry a "Coming back after a break" section: `my_courses`, then look at the folder and call `check_project` ONCE, then `open_lesson`.
- `open_lesson` adds a `[Returning learner: ...]` note when the lesson was last touched 6 or more hours ago (`RETURNING_AFTER_HOURS` in `server/mcp.ts`).
- When the learner continues inside a lesson, the `[Resuming: ...]` note says what to do for the phase the server remembers: `coded` (look in the folder, do not write the files again), `understood` (teach step 2, then `get_code` once), `verified` (go on with the tests that are left).
- Re-serving step 1 restarts the clock of the understanding question, so an old stamp from an earlier session cannot let the AI answer at once.

None of this is enforced by the server (it cannot see the learner's folder or hear what the AI says); it is repeated at every point where the AI could lose the flow. The locks in `server/gates.ts` stay the only hard rules.

## Every model in the recommended apps

Checked in the apps' own documents on 2026-11-20. Model lists change often; check again before you rely on a row. Cost does not matter here: the goal is that every model the learner can pick follows the same flow.

| App                | Models the documents list                                                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Claude Code        | Aliases default, best, fable, opus, sonnet, haiku, opusplan. On the Anthropic API: Fable 5/5.1, Opus 5.5, Sonnet 5/5.5, Haiku 5.5. Older: Opus 4.6, Sonnet 4.6/4.5, Haiku 4.5.                                                       |
| GitHub Copilot     | 28 models: GPT-5.3-Codex, GPT-5.4 nano, GPT-5.6 and GPT-6 / 6.1 families (Luna, Sol, Terra, Astra), Claude Fable, Opus, Sonnet and Haiku, Gemini 3.8 Flash, Gemini 4 Argon, MAI-Code-1.1-Flash, Kimi K3, Grok 4.5 to 4.7, plus Auto. |
| OpenAI Codex       | GPT-6.2 Astra and Sol, GPT-6 Astra and Luna, GPT-6.1 Sol and Terra.                                                                                                                                                                  |
| Cursor             | Cursor's own Grok and Composer models, Claude Fable, Haiku, Opus, Sonnet, Gemini 3.1 Pro, 3.8 Flash, Gemini 4, GPT-5.6, Muse Wonder, plus Auto.                                                                                      |
| Google Antigravity | Gemini 4 (Neon, Carbon, Argon, Hydrogen), Gemini 3.x Flash and 3.1 Pro, Claude Sonnet and Opus, GPT-OSS-120b.                                                                                                                        |

What the documents say, and what was done:

- The documents do not state any model that lacks tool calling or MCP in these apps. Context windows are large (about 1M tokens) and the guide (about 6,000 characters) and replies (under 9,500) are small for them.
- Model tiers differ in behaviour, not in ability. Fast tiers (Luna, Haiku, Flash, MAI-Flash, GPT-OSS, Kimi) tend to skip the explanation and ask the question. Reasoning/agent tiers (Opus, Sol, Astra, Fable, Grok) tend to build the whole project alone. The rules for both are in the guide: teacher, not an autonomous agent; explain first (Part 1, Part 2); stop. The server repeats them in every reply and enforces the order with locks, so a model that ignores the guide still cannot skip ahead.
- Tool schemas: the server now sends small, plain schemas (no `$schema` line and no huge default integer minimum). Gemini-family and open-weight models are the ones that reject or mishandle those keywords.
- Limits that apply: Claude Code warns above 10,000 tokens of tool output and cuts at 25,000; Codex's tool timeout is 60 s by default. Our replies are far below these.
- Codex logs in to remote MCP servers with OAuth: the learner runs `codex mcp login` if the connection is unauthenticated, and the callback must allow a changing local port.
- Not possible from here: running every model. Test a real account on this matrix before you promise it: one fast model and one reasoning model per app (for example Haiku and Opus; Luna and Sol; Flash and Gemini 4; Composer and Grok). Pass = the first reply explains before it asks, it stops after the question, and no file is written before unlock_code.
- Below about 2 billion parameters, models cannot do multi-turn tool calls reliably. None of the models above is in that class.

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
