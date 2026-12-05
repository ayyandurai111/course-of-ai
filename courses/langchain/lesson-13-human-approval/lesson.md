# Lesson 13: Human Approval

Goal: pause the agent before a risky action, so a person can approve, edit or reject it.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Guardrails". Its goal, in the lesson's own words, is: "protect the agent and its users with personal-data filters, call limits, and defenses against instructions hidden in documents." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Some actions need a yes from a person
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

One day Meena tells the agent: "Clean up my workspace." The agent has a `delete_file` tool, and it picks the wrong file. A deleted file does not come back. Reading a file is harmless. Deleting, sending an email or paying money is not. For the risky tools you want the agent to **stop and ask a person** first. This is **human-in-the-loop**.

### How a pause works
LangGraph, the layer under your agent, can **interrupt** a run: it saves the whole state, stops, and lets the program continue much later (even in another process) from the same point. That is why two things are required: a **checkpointer** to save the state, and a **thread id** to find it again. The same two things you used for short-term memory.

### The middleware: HumanInTheLoopMiddleware
It comes from `langchain.agents.middleware`. Its main parameter is `interrupt_on`, a dictionary from a tool name to a rule:

    HumanInTheLoopMiddleware(interrupt_on={
        "delete_file": {"allowed_decisions": ["approve", "edit", "reject"]},
        "read_file": False,
    })

- A dictionary with `allowed_decisions` means: pause and ask. The list says which answers the person may give: `approve`, `edit`, `reject`, and `respond` (for tools where a human acts as the tool, such as an "ask the user" tool).
- `True` means pause, and allow all decisions.
- `False` means never pause for this tool. A tool that is not listed also runs without a pause.
- `description` (a string, or a function) sets the text shown to the reviewer.
- `interrupt_mode`: by default the run pauses once per model turn, and all the risky calls of that turn come together. With `interrupt_mode="per_call"` it pauses once per tool call. The LangChain docs recommend the per-call mode for new agents, and say it will become the default. We use the default, because the code is simpler.

### What happens at a pause
1. The model proposes tool calls.
2. The middleware checks `interrupt_on`. If a call needs approval, it builds a request (a list of `action_requests`, each with a `name`, `args` and a description) and calls `interrupt`.
3. `agent.invoke(...)` returns, and the run is paused. The pending actions are in the saved state: `agent.get_state(config).interrupts`. Each interrupt has a `.value` that holds the `action_requests`.
4. You show them to a person and collect decisions.

### How to resume
You continue the same thread by sending a `Command` (from `langgraph.types`) with the decisions:

    agent.invoke(Command(resume={"decisions": [decision1, decision2]}), config)

You must give **one decision per action, in the same order** as the actions in the request. The three main decisions look like this:

| Decision | Shape | What happens |
| --- | --- | --- |
| Approve | `{"type": "approve"}` | The tool runs as the model asked |
| Edit | `{"type": "edit", "edited_action": {"name": "...", "args": {...}}}` | The tool runs with YOUR arguments instead |
| Reject | `{"type": "reject", "message": "why"}` | The tool does not run, and the message goes back to the model as the reason, so it can change its plan |

Newer LangChain versions can also return an object from `invoke` (the docs examples pass `version="v2"`), so our helper function reads the messages in both shapes.

### Designing it well
Ask only for the risky tools, or people stop reading and click "approve" without thinking. Show the exact arguments. A reject message is useful, because the model reads it. And approval does not replace the other defenses: our file tools still have the workspace fence, so even an approved `../outside.txt` is refused.

### Before the code
Teacher note: Ask this one question and wait: "After a person decides, what do you send to resume the paused agent?" Turn it into a multiple-choice question with these four options, in this order: A) A Command with one decision per action, on the same thread. B) A new agent with the same tools and the same question. C) The original question again, but on a brand new thread. D) Nothing at all, because a paused agent resumes on its own. (the right option is A; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(13) once). New: src/mylc/tools/files.py and src/mylc/tools/__init__.py (changed: the new tools write_file and delete_file, listed in RISKY_TOOLS), src/mylc/middleware/approval.py, scripts/approve.py and tests/test_approval.py. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: approval.py holds the HumanInTheLoopMiddleware setup, the three decision helpers, pending_actions (reads the interrupts) and run_with_decisions (the pause-ask-resume loop); approve.py is only the part that asks a person. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "For the task 'create scratch.txt, then delete scratch.txt', how many times will the program pause?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. Tell the learner that the default task makes and deletes scratch.txt, so no sample file is at risk. Remind them that the checkpointer and the thread id are what make resuming possible. If invoke returns an unexpected object, read the error together and check the human-in-the-loop page of the official docs. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code has three parts. `src/mylc/tools/files.py` and `__init__.py` get two risky tools, `write_file` and `delete_file`. They use the same workspace fence as the read tools, and the list `RISKY_TOOLS` keeps them apart from the safe `TOOLS`. `src/mylc/middleware/approval.py` sets up `HumanInTheLoopMiddleware`, with the three decision helpers (`approve`, `edit`, `reject`) and the loop `run_with_decisions`, which runs the agent, asks for a decision for every waiting action, and resumes. `scripts/approve.py` asks YOU in the terminal.

First the fast tests, which use a fake agent and need no model and no key:

    pytest tests/test_approval.py

Then run the agent and answer its questions. By default it creates `scratch.txt` and deletes it:

    python scripts/approve.py

New this lesson:
- `src/mylc/tools/files.py` and `__init__.py` (changed: `write_file`, `delete_file`, `RISKY_TOOLS`)
- `src/mylc/middleware/approval.py` (the pause, the decisions and the resume loop)
- `scripts/approve.py` (you decide)
- `tests/test_approval.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, run `python scripts/approve.py --auto reject`. Read the agent's final answer. The reject message went back to the model, and it had to change its plan.

Second, run it again by hand and answer `edit` for the first action. Change the path to `scratch2.txt`. What does the agent do when the result is not what it asked for?

Third, run `python scripts/approve.py "Create a file called ../outside.txt that contains hi"` and answer `approve`. The fence still refuses it: approval is one layer, not the only one.

### Before you go on
Your agent can now be stopped before it does harm. The next lesson adds more protection: personal data, limits on cost, and instructions that hide inside documents.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which of your own agent's tools should always need a person's approval, and which should never need it?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
