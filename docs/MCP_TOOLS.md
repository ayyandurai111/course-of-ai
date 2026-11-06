# MCP tools

Server name: `ai-courses`. Address: `https://YOUR-SITE/mcp`. Every call needs `Authorization: Bearer <access token>`, the OAuth token Supabase Auth gives the app after the learner signs in.

One sign-in works for every course. The server only shows and serves the courses the learner is enrolled in. If a learner asks for a course they have not enrolled in, the answer is the same as for a course that does not exist.

| Tool              | Inputs                                           | What it does                                                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `list_courses`    | none                                             | Lists **only the courses this learner is enrolled in**, with progress (for example "3 of 17 lessons done"), and returns the teaching rules for the AI. Called first in every session.                                        |
| `save_goal`       | `course`, `goal`                                 | Saves the agent the learner wants to build (asked in lesson 1). Call again to change the goal.                                                                                                                               |
| `list_lessons`    | `course`                                         | Lists the lessons of one enrolled course, done / not done.                                                                                                                                                                   |
| `get_lesson`      | `course`, `lesson` (optional), `step` (optional) | Returns one step. With no `lesson` the SERVER picks the lesson to study now (the introduction until a goal is saved, then the first lesson not done) and resumes at the saved step. The last step also carries the exercise. |
| `get_lesson_code` | `course`, `lesson`, `filename` (optional)        | No filename: every code file of the lesson, to write into a folder `lesson-XX`. With a filename: just that file.                                                                                                             |
| `get_exercise`    | `course`, `lesson`                               | The "your turn" exercise.                                                                                                                                                                                                    |
| `save_progress`   | `course`, `lesson` (optional)                    | Marks the lesson (default: the current one) as finished, and names the next lesson in the reply.                                                                                                                             |

## Introduction and the learner's goal

The introduction is **lesson 1**, a normal lesson (`courses/<id>/lesson-01-introduction`; every course starts at lesson 1). The AI teaches it step by step with `get_lesson`, and its last step asks one open question: "What agent do you want to build?" The answer is saved with `save_goal` (3 to 500 characters, one line; calling it again replaces the goal). Lesson 1 needs no goal and opens first. Until a goal is saved, lessons 2 and up (`get_lesson`, `get_lesson_code`, `get_exercise`, `save_progress`) answer "The introduction is not done yet", and `save_progress` for lesson 1 itself is refused. After the goal is saved and lesson 1 is finished, lesson 2 opens like any other lesson. The goal is shown in `list_courses`, in the header of `get_lesson_code`, on the learner's course card and in the Admin table.

The learner does not write code. `get_lesson_code` returns the **reference code**, a working generic example, and tells the AI to write the learner's own agent for their goal into one folder, `my-agent`, adding to what earlier lessons built. Migration `0005_goals_intro.sql` added the `learner_goals` table; an earlier migration removed the old `courses.intro` column; `0007_lessons_start_at_1.sql` moved every lesson number up by one so lessons start at 1.

## Fewer calls per lesson

A lesson with N steps used to take N + 4 calls (`list_lessons`, N x `get_lesson`, `get_lesson_code`, `get_exercise`, `save_progress`). Now it takes N + 2: `list_courses` shows the next lesson, `get_lesson` needs no lesson number and brings the exercise with its last step, and `save_progress` names the next lesson. Inside a call, the learner's place (lessons, done, goal) is read in one round trip by `loadPosition` in `server/mcp.ts`, and a lesson the server chose itself is not checked twice. Asking for the step the learner is already on writes nothing. The old calls with a `lesson` number still work, so old tests and habits keep running, and the order is still enforced on the server.

## Lessons open in order

A lesson is open when every lesson before it is done. Each lesson has one of three states: `done` (always open, for review), the first not-done lesson (`study this next`), and `locked` (everything after it). The server enforces this in `get_lesson`, `get_lesson_code`, `get_exercise` and `save_progress`, so an AI cannot skip ahead even if the learner asks. A locked lesson gets an error that names the lesson to finish first. `save_progress` is what unlocks the next lesson. The rule lives in `supabase/functions/_shared/order.ts` and is shared with the website, which shows the progress bar, the "Up next" lesson and the lock icons. Progress is stored in the existing `progress` table, so no new migration is needed.

## Resume where the learner stopped

Every time `get_lesson` serves a step of an unfinished lesson, the server saves that step in the `lesson_state` table (one row per learner per lesson). In the next session:

- `get_lesson` with no `step` continues from the saved step and adds a note telling the AI to ask the learner whether to continue or start again. `get_lesson` with `step: 1` starts again.
- `list_lessons` shows `stopped at step 4 of 6` on the current lesson, and `list_courses` shows a `Resume:` line.
- The website shows a "Continue: lesson 3, step 4 of 6" line on the course card.

A saved step is ignored once the lesson is finished, and step 1 is not treated as something to resume. The table is part of `migrations/0001_schema.sql`.

`course` is the course id from `list_courses` (for example `ai-harness-engineering`).

## See them yourself

You need an access token. For a quick test, log in on the website, open the browser console and run `JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.includes('auth-token')))).access_token`. It expires after about an hour.

With curl (lists the tools):

    curl -s -X POST "https://YOUR-SITE/mcp" \
      -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json, text/event-stream" \
      -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

With curl (calls list_courses, so you see which courses this learner can reach):

    curl -s -X POST "https://YOUR-SITE/mcp" \
      -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json, text/event-stream" \
      -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"list_courses","arguments":{}}}'

In Claude Code, after adding the server, type `/mcp` and pick `ai-courses`.
