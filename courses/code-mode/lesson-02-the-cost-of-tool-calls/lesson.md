# Lesson 2: The Cost of One-by-One Tool Calls

Goal: See, with real numbers, what normal tool calling costs when a job needs many tools and many results.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Write Code, Not Calls". Its goal, in the lesson's own words, is: "Give your agent one tool, execute_code, and let the model write a short program that does the whole job." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: A normal agent reads a whole shop
Teacher note: Tell the story first, in your own words. Then explain the three costs one at a time. Keep every sentence short. When the learner has the idea, end with the question note.

A developer has a small shop with 120 orders and 40 customers. The orders come from a tool that gives 20 orders per page, so there are 6 pages. Someone asks: "Which 3 customers have the highest total money in cancelled orders?"

The agent cannot answer from memory. It asks for page 1. Twenty orders come back, each with its items, its total and a note. It asks for page 2, then page 3, and so on. Then it needs the customer names, so it asks for them too. After about ten calls it has seen the whole shop, and it adds up the totals in its head.

Nothing here is broken. Every call worked. But look at what the conversation looks like now.

### What a round costs
A model reads **tokens**, which are small pieces of text. A word is about one or two tokens. You pay for tokens (and wait for them) every time you call the model, both the ones you send and the ones the model writes.

Here is the part that surprises people. The model has no memory between calls. To make the next call, your program sends the **whole conversation again**: the question, every tool call so far, and every result.

### Why the cost grows
Say each page of orders is about the same size. Call 1 sends the question. Call 2 sends the question plus page 1. Call 3 sends the question plus pages 1 and 2. Call 10 sends nine pages. You do not pay for ten pages. You pay for 1 + 2 + 3 and so on, which grows much faster than the number of calls.

**The 10th call costs more than the 1st call, because every earlier result is sent again.**

### Three costs, not one
- **Money and tokens.** More tokens sent means a bigger bill, or a bigger share of a free limit.
- **Time.** Each call is a trip to the model. Ten calls mean ten trips, and a long conversation makes every trip slower.
- **Mistakes.** When the conversation is long, the model can lose a number, skip a page, or add up wrong. It is doing arithmetic in its head over thousands of tokens.

### What we will measure
Your agent counts five things, and all of them are real numbers from the model service, not guesses: **model rounds** (how many times we called the model), **tool calls** (how many tools ran), **tokens sent**, **tokens written**, and **seconds**. It also checks if the final answer is right, because a cheap wrong answer is worth nothing.

### Before the code
Teacher note: Ask this one question and wait: "An agent makes 10 tool calls, and every result is long. Why does the 10th call cost more than the 1st?" A good answer: Because the whole conversation, with every earlier result, is sent again each time. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: The shop and the meter
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(2) once). New files: src/codemode/shop.py, tools.py, tasks.py, meter.py, direct_loop.py and scripts/direct.py (all inside the learner's `my-codemode` folder). The shop is only an example. Adapt it to the learner's own goal: keep the same shape (about 40 people, about 120 records, one status field, paged lists of 20, six tools: a paged list and a get-one for each of three kinds of thing) but use the learner's own words, such as tickets instead of orders. Keep the pretend data made by code with a fixed seed, and keep `tasks.py` with three questions of the learner's world whose right answers are worked out by plain code, never by the model. If the learner's goal does not fit, use the shop as it is. Show the files and point at four things: the docstring of each tool (the model reads it), `FUNCTIONS` and `TOOL_SCHEMAS` (the same six tools written two ways, which "Tools as a Typed API" fixes), `run_direct` (every result is appended to `messages`), and `Meter` (it adds up `usage` from the model service). Run `python scripts/direct.py` yourself only to show the command; the learner runs it and tells you what they saw. Ask them to read out: the tool calls, the tokens sent, and whether the answer was correct. Never say the numbers are good or bad before they report them, and never invent numbers. If the run is stopped by a rate limit, tell them to wait a minute and run it again.

Your teacher builds the shop, the six tools and the meter. Nothing here is Code Mode yet. This is the normal way, and it is the number to beat.

### What the code adds
- `shop.py` makes a pretend shop with 120 orders and 40 customers. The data is made with a fixed seed, so you and your teacher always see the same shop.
- `tools.py` has six plain functions. The docstring of each one is what the model reads to learn what the tool does.
- `tasks.py` has three questions, and the right answers are worked out by ordinary code. The model never sees them. We use them to check the answers.
- `meter.py` counts the rounds, the tool calls and the tokens.
- `direct_loop.py` is the normal loop: the model asks for one tool, we run it, and the result goes back into the conversation.

Run this in `my-codemode`:

    python scripts/direct.py

It asks the first question, prints each tool call as it happens, then prints the answer, whether it was correct, and one line of numbers. Look at the line "tokens sent". Write it down, because the next lessons try to beat it.

## Step 3: Break it
Teacher note: Give the experiments one at a time. After each one, ask the learner what the numbers did, then tell your teacher's explanation in one or two sentences. Put the code back after each experiment. Never say what the numbers will be: let the learner report them.

Try these one at a time and put everything back after each one.

First, run `python scripts/direct.py 2` and `python scripts/direct.py 3`. These are the other two questions. Does the number of tool calls change? Does the tokens-sent number?

Second, ask your teacher to change `PAGE_SIZE` in `tools.py` from 20 to 5, then run `python scripts/direct.py` again. There are now more pages, so what happens to the number of calls and to the tokens sent?

Third, run the same question twice without changing anything. The numbers will not be exactly the same. Models do not always take the same path, so one run proves little. We come back to this in the last lesson.

### Before you go on
You saw the cost: every result goes back into the conversation, and the model does the adding in its head. What if the model did not have to read the 120 orders at all, and a small program did the adding instead? That is the next lesson, "Write Code, Not Calls".
