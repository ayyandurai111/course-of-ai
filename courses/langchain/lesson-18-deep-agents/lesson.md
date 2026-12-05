# Lesson 18: Deep Agents

Goal: hand a big, multi-step job to a deep agent that plans, delegates and writes files.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "LangGraph". Its goal, in the lesson's own words, is: "draw the steps of a workflow yourself as a graph, with state, nodes, edges and a loop." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: When one loop is not enough
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Meena asks for a report: compare the return rules for three kinds of product and list all the shipping options. An agent from the Your First Agent lesson answers questions, but this is a **job**: several lookups, a plan, a written result. A normal agent can lose track, forget a part, or fill its context with raw search results. A **deep agent** is built for this kind of long job.

### What Deep Agents is
**Deep Agents** is a separate package (`pip install deepagents`) built on top of LangChain and LangGraph. It needs Python 3.11 or newer. Its main function, `create_deep_agent`, gives you a LangChain agent with several things already included:

- **Planning.** A to-do tool, so the agent writes a plan and ticks it off.
- **A file system.** Tools to list, read, write and edit files. By default these files live in a virtual file system inside the agent's state, so it can save notes and results without filling its context, and your real files are not touched.
- **Subagents.** A built-in `task` tool that hands a piece of work to a subagent. The subagent works in its own context and returns a result, which keeps the main agent's context clean. There is always a general-purpose subagent, and you can add your own.
- **Help with long contexts.** In current versions, tools and middleware that keep the context small, such as summarizing long conversations and saving large outputs to files (check the docs for the version you install).

### The function and its parameters
`create_deep_agent` accepts the parameters you know from `create_agent`, and more:

| Parameter | What it does |
| --- | --- |
| `model` | Any LangChain chat model object, or a model string |
| `tools` | Your own tools, added to the built-in ones |
| `system_prompt` | Your instructions. They are **added to** the default instructions, so write with them, not against them |
| `middleware` | Your own middleware (the Middleware lesson), added to the defaults |
| `subagents` | Your own subagents (see below) |
| `backend` | Where the files live: the default in-memory state, a real folder (`FilesystemBackend`), a store, or a `CompositeBackend` that sends some paths (like `/memories/`) to permanent storage |
| `skills`, `memory`, `permissions` | Skill folders to load on demand, memory files for the prompt, and rules for which files may be read or written. The docs describe each |
| `interrupt_on` | Human approval for chosen tools, like the Human Approval lesson |

A command-execution tool exists only when the backend is a **sandbox** that supports it. The default backend cannot run commands, which is the safe choice.

### Describing a subagent
A subagent is a dictionary: a `name`, a `description` (the main agent chooses by it), a `system_prompt`, its `tools`, and optionally its own `model` and `middleware`. If you leave out the model, it uses the main agent's model. For more complex cases you can pass a ready-made LangGraph graph as a `CompiledSubAgent`.

### When to use it, and when not
Use a deep agent for long jobs with many steps, plans, and results that should be saved: research, reports, large code changes. Do not use it for a quick question: it makes many more model calls, costs more, and needs a strong model that follows long instructions. A simple `create_agent` is better for simple work.

### Honest cautions
The package is still before version 1.0, so its API changes faster than LangChain's. Pin the version you tested and read the release notes before you upgrade. The file system and the subagents add power and add risk, so keep real file access narrow, and use `permissions` and `interrupt_on` when the agent can change real files. Everything from the Human Approval to Fault Tolerance lessons (approval, guardrails, retries) applies here as well.

### Before the code
Teacher note: Ask this one question and wait: "Compared with a plain create_agent agent, what does create_deep_agent add by default?" Turn it into a multiple-choice question with these four options, in this order: A) A graphical interface for chatting with the agent in a browser. B) Free access to larger models without any API key. C) A to-do planning tool, virtual file tools, and the ability to use subagents. D) A built-in database that indexes all of your documents. (the right option is C; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(18) once). New: src/mylc/deep/deep_agent.py (build_deep_agent and researcher_spec), scripts/deep_demo.py and tests/test_deep.py; config.py gets DEEP_RECURSION_LIMIT and requirements.txt gets deepagents. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: researcher_spec is a plain dictionary (so it can be tested), build_deep_agent passes the document-search tool only to the researcher subagent, and the demo prints each model step, each tool result, and at the end the files and to-do items in the final state. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "Before it writes the report, what do you think the deep agent will do first?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. Tell the learner to run pip install -r requirements.txt again first, because deepagents is new and needs Python 3.11 or newer. A deep agent makes many calls, so the free API limits may slow it down: let the learner wait a minute and run again. The files it writes live in the virtual file system of the agent, not on the learner's disk. If a parameter or a name differs in the installed version, read the error together and check the Deep Agents pages of the official docs. If the model struggles with the long default instructions, say so honestly and let the learner try another model in MODEL. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is small. `src/mylc/deep/deep_agent.py` has `researcher_spec` (a subagent as a dictionary) and `build_deep_agent`, which calls `create_deep_agent` with your model, a system prompt and the researcher. The researcher is the only one with the document-search tool from the Agentic RAG lesson. `scripts/deep_demo.py` gives the agent a report job and prints what it does, step by step, from the state it streams.

    pip install -r requirements.txt
    pytest tests/test_deep.py
    python scripts/deep_demo.py

New this lesson:
- `src/mylc/deep/deep_agent.py` (the deep agent and its researcher)
- `scripts/deep_demo.py` (a report job, with every step shown)
- `tests/test_deep.py` (fast tests, no network)
- `src/mylc/config.py` (a higher step limit) and `requirements.txt` (one new package)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, read the printed steps. Find the planning step, the delegation to the researcher, and the file write. Which of them would a plain agent not have done?

Second, give it a small job: `python scripts/deep_demo.py "How much is express shipping?"`. Does it still make a plan and a file? Is that worth the extra calls?

Third, remove the sentence "Hand every document lookup to the researcher" from `DEEP_PROMPT`. Where does the agent look for facts now, and does the report keep its source file names?

### Before you go on
A deep agent decides its own steps. Sometimes you want the opposite: the steps are fixed, and you want to draw them. That is LangGraph, in the next lesson.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What is one long job in your own agent's work that would suit a deep agent, and what real files would you NOT let it touch?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
