# Writing one lesson

A lesson is read **aloud, one step at a time, by an AI teacher** to a learner who does not write code. It is not an article. It is a script the teacher turns into conversation, plus reference code the teacher adapts to the learner's own project. Use this file for every lesson, whether you are writing a whole course or adding one lesson to an existing one.

Before writing, read one neighbouring lesson to match its voice, and read the previous lesson's `code/`, because yours extends it.

## Process

1. **Fix the one idea.** Write the goal as one sentence: "the learner can ___ because ___". If you need "and" twice, it is two lessons; tell the user.
2. **Name the new ability.** Finish this first: "Your agent can now: ___". Everything in the lesson exists to earn that sentence.
3. **Draft the steps** (usually 3 to 6): story or puzzle, the idea, build it, break it, bridge to the next lesson. Drop or merge steps for a small idea.
4. **Write the reference code**: the previous lesson's project plus this lesson's one new part. Small, runnable, no secrets.
5. **Write the exercise**: one new ability to ask the AI to add, one thing to check, one question to think about, then the "Your agent can now:" line.
6. **Self-check** (below), then run the validator and fix every error.

## Self-check

- Short plain sentences; a learner who reads English as a second language should follow. Explain a term the first time it appears, calmly, without "as you know".
- One idea per step. Each step ends where the teacher can stop and ask the learner something.
- Step 1 and every step that needs the teacher to act has a `Teacher note:` saying what to do and when to stop and wait. Instruction-only "Break it" steps may omit it.
- The learner never types code: "your teacher changes X; you run it and tell your teacher what you see".
- Stories are about "a developer" or "a team", never the teacher's own experience.
- No claim of success before the learner reports what they saw.
- Facts that can go stale (versions, limits, prices) are avoided, or marked "at the time of writing" and checked by search.
- No real keys; secrets live in environment variables.
- Exercise ends with `Your agent can now: ...` and matches the lesson goal.

---

# Patterns and templates

## lesson.md skeleton

```markdown
# Lesson 3: Tool Design

Goal: one sentence, what the learner can do or understand afterwards.

## Step 1: A concrete puzzle or story
Teacher note: Tell it as a short story, do not lecture. Ask the learner what they think went wrong, then wait.

Story text in plain sentences (about 120-250 words). Then the idea behind it,
under `###` sub-headings if it needs to be split.

### A short sub-heading for each idea
Explanation. Bold the one sentence the learner should remember.

## Step 2: Build it
Teacher note: Call get_lesson_code(3). Point at the two or three lines that matter. Give the command and ask the learner what they expect to see. Never say it worked until they tell you what they saw.

What the code adds, then the exact command in an indented block:

    python app.py "example task"

What the learner should see, and why.

## Step 3: Break it
Try these one at a time and put everything back after each one.

First, change X and run again. ... Second, ... Third, ...

### Before you go on
Two or three sentences: the limit of this lesson and the question the next lesson answers.
```

Rules the loader and teacher depend on:
- Only `## ` starts a new step. Use `###` for anything inside a step.
- `## Step N: Title` with N counting from 1.
- Commands go in four-space-indented blocks, not fences, to match the existing courses.

## Teacher notes

A teacher note is an instruction to the AI, written in the imperative, directly under the step heading. Good ones say:
1. what to do first (tell a story, ask a question, fetch code),
2. what to look for in the learner's answer,
3. where to stop and wait.

Weak: "Teacher note: Explain tools."
Strong: "Teacher note: Ask the learner to guess which tool the agent will call first, and wait. Then call get_lesson_code(3) and point at the description of read_file."

Tool names the AI has: `list_courses`, `list_lessons`, `get_lesson`, `get_lesson_code(lesson[, filename])`, `get_exercise`, `save_progress`, `save_goal`. Do not invent others in teacher notes.

## Step arc that works

1. **Puzzle or story**: a problem the learner can feel, before any term is defined.
2. **The idea**: 2 to 4 short sub-sections; one bold takeaway each.
3. **Build it**: the reference code, one command, one expected result.
4. **Break it**: 3 small experiments that show why the design is the way it is. A failed experiment teaches more than a success.
5. **Bridge**: the limit you just hit, and the question that opens the next lesson.

Small lessons can merge 3 and 4; the introduction lesson has its own shape (see `platform-format.md`).

## Reference code (`code/`)

- A working generic example, not a puzzle. The AI adapts it to the learner's goal.
- Cumulative: lesson N contains lesson N-1's files plus the one new idea, so the AI can continue the same project folder. Say in the teacher note which file is new.
- Small: aim for files a learner could read in a few minutes. Comment the lines the lesson points at.
- Include `requirements.txt` (or the language's equivalent) when there are dependencies.
- Read secrets from environment variables only. Never embed a key, even a fake that looks real.
- Everything in `code/` is sent to the AI, so no build output, caches or large data files.

## exercise.md

```markdown
# Your turn: Lesson 3

One new ability for the learner to ask the AI to add (name it, say what it takes in and returns).
One thing to check or try, with a concrete expected result.
One question to think about.

A good result: how the learner knows it worked.

Your agent can now: <the lesson's new ability, in one clause>.
```

It is not code homework. The learner decides, the AI writes, the learner runs and reports. Give hints about thinking, never code.

## Worked example of a weak vs strong step opening

Weak: "Context windows are limited. Here is how they work."
Strong: "Say a support agent has been chatting with a customer for an hour. Then it asks for the order number the customer gave in the first minute. Why might it have lost it?"
