# Lesson 9: Planning, Orchestration, and Multi-Agent Systems

Goal: plan big jobs, and split them between a lead agent and helper agents with clean contexts.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Safety, Permissions, and Sandboxing". Its goal, in the lesson's own words, is: "build a harness that stays safe even when the model is tricked, using layers instead of one wall." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Forty files, one crowded mind
Teacher note: Tell both halves of the story. Ask the learner why the second report is better.

Say a developer asks her agent to review a project with forty files and write a report. The agent reads file after file. By file twenty-five its context is full of code it no longer needs, and the report is thin and vague.

Now say she builds it differently. A lead agent splits the project into four parts and hands each to a helper. Each helper reads its files and sends back five lines. The lead writes the report from four short summaries. The report is better, and the lead's context never got crowded.

The helpers did not know more than the first agent. They just did the reading in separate rooms. Big jobs need a plan, and sometimes more than one agent.

### Three ways to plan
Planning means deciding what to do before you do it. There are three common ways, from simple to complex.

The simplest is to do nothing special: the model thinks a little before each action and the loop from "The Agent Loop" does the rest. For short jobs this is enough, and you should try it first.

The second is to **write the plan first**. Ask the model for a short numbered list before it starts, and keep the list in view, for example in a task list or notes file as in "Memory and State". A written plan helps on long jobs because it survives trimming and compaction ("Context Engineering") and keeps the agent from drifting. Its weakness is that plans can be wrong, so let the agent change the plan when it learns something new.

The third is to **split the job between agents**: a lead agent makes the plan and gives parts of it to helpers. This is the orchestrator-worker pattern.

You may also read about "workflows" and "agents". In Anthropic's post "Building effective agents", a workflow is a path that your code decides in advance, such as always doing step A then step B. An agent is a system where the model decides the path as it goes. Your minihar is an agent. Many good products mix both: fixed code for what you can predict, an agent for what you cannot.

### What a helper really is
A helper, also called a subagent, is not magic. It is the same loop you built in "The Agent Loop", started with a fresh messages list. You give it a task, it works with its own tools and its own context, and it returns an answer. The lead never sees the helper's steps, only its final answer.

This gives you two things. First, **clean context**: a helper can read twenty files and the lead only receives a short summary. Second, **parallel work**, because helpers that do not depend on each other can run at the same time.

Anthropic described this in "How we built our multi-agent research system". A lead agent plans and starts several helpers, each with its own context window. On Anthropic's internal research test, a lead-and-helper setup beat a single agent by 90.2%, mostly on broad questions with many independent parts. They also reported about fifteen times more tokens than an ordinary chat. That is one company's own test, so do not expect the same numbers for your task. But the cost is real: more agents means more tokens, and so more money.

### When more agents make it worse, and how to hand over work
Not every job should be split. The team at Cognition, who build a coding agent, argued in 2025 in "Don't Build Multi-Agents" that parallel agents make hidden choices. Their example: ask one agent to build the background of a game and another to build the bird. Each makes its own choices about style, and the two parts do not fit together. Actions carry implicit decisions, and conflicting decisions give bad results. About ten months later they wrote a follow-up, "Multi-Agents: What's Actually Working", saying they now ran multi-agent systems that work in practice. One finding was surprising: a review agent worked best when it did not share context with the coding agent. So the field has not settled this, and the advice may change again.

A safe rule for now: helpers that read and report are low risk, because two readers cannot conflict. Helpers that write are riskier, because they can make clashing choices. Start with reading helpers. If you need several writers, give each its own clear part and make one agent the owner of the final result.

**Handing over work well.** A helper cannot see your conversation. It knows only what you put in the task. Vague tasks lead to wasted or repeated work. A good task says what to look at, what to find out, what to return, and when to stop. Compare "Look at the code." with "Read the files in the folder `billing/`. Find every place where a price is rounded. Return a list of file name and line number, one per line, with a few words about each. Stop after reading at most 10 files." The second is the "Tool Design" habit again: a description written for a reader who knows nothing else. Also say how long the answer should be, since it goes into the lead's context.

### Before the helpers
Teacher note: Ask this one question and wait: "Why does a helper agent start with a clean context, and why is that good for the lead agent?" A good answer: The helper reads in a separate room, so the lead's context stays small and only gets a short summary back. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(9) once). New: src/minihar/orchestration/helpers.py (and an empty __init__.py in that folder); src/minihar/loop.py changes. Show run_loop and run_helper in src/minihar/loop.py and the ask_helper tool in src/minihar/orchestration/helpers.py. Point out what the helper does NOT get: no save_note (cannot write memory), no ask_helper (cannot start more helpers), and a small step limit. Ask the learner to guess whether helpers will use more or fewer tokens in total. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

The loop is now one reusable function, `run_loop`, used by both the lead and the helper. The lead has a new tool, `ask_helper`. When it is called, minihar starts a second loop with a fresh messages list, read-only tools and a small step limit. Only the helper's final answer goes back to the lead.

    python scripts/run.py "Use helpers to read each .py and .md file in the workspace folder. Write a short report on what each one is for."

The workspace has three Python files and two Markdown files (`notes.md` and `docs/usage.md`), so the lead has real work to hand out. Watch the labels in the output: the `[helper]` lines are steps the lead never sees. Compare the total token count at the end with a run of the same task with "Do not use helpers." added.

### Where the helper code lives
What makes a helper different from the lead is data: its tool list, its instructions, its step limit and the `ask_helper` tool that starts it. That data goes in a new folder, `src/minihar/orchestration/`, in the file `helpers.py`. The function that runs a helper, `run_helper`, stays in `src/minihar/loop.py` next to `run_loop`, because a helper is just that loop started a second time. Later lessons may add other ways to organize agents to the same folder.

New this lesson:
- `src/minihar/orchestration/helpers.py` (what a helper is: tools, instructions, limit, and the `ask_helper` tool)
- `src/minihar/orchestration/__init__.py` (makes the folder a package)

## Step 3: Break it
Teacher note: One test at a time. Before the second test ask what the lead will do when a helper stops after one action. Before the third ask what happens to the lead's context when a helper sends back a very long answer. Make each edit yourself and put everything back afterwards.

First, shorten the `ask_helper` description (in `src/minihar/orchestration/helpers.py`) to "Ask a helper." and give the same job. Look at what task text the lead sends. Does the helper get enough information? It cannot ask the lead a question, so it does its best with what it has.

Second, set `HELPER_MAX_STEPS = 1` in `src/minihar/orchestration/helpers.py`. The helper has time for one action and then stops. Look at what the lead receives and what it does next.

Third, remove the line in `HELPER_SYSTEM` (same file) that limits the answer to eight lines, and give a job where the helper reads a lot. The helper's answer now goes into the lead's context. This is the "Context Engineering" problem coming back through a side door.

### Before you go on
Your agent can now plan, split work, and use helpers with their own clean context. Look at how much power it has gathered: it can read files, write notes that last, start other agents, and connect to servers you did not write. Each is useful, and each is also a way for something to go wrong. That brings us to the question the second half of the course has been moving toward: what should an agent be allowed to do, and how do you stop it when it should not? That is the next lesson, "Safety, Permissions, and Sandboxing".

Teacher note: Before you call ship_and_next, ask this one question and wait: "Is there a job in your agent that is big enough for a helper? What would you tell that helper in two lines?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
