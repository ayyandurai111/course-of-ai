# Lesson 4: Your First Agent

Goal: build an agent with create_agent and watch it run the loop you did by hand.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Structured Output". Its goal, in the lesson's own words, is: "make the model and the agent return typed data your program can use, not only text." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The loop, built for you
Teacher note: Tell the story first. Then teach the function, its parameters, the input and output shape and the brake one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands when the loop ends, because the question is about it. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Remember the developer from the Tools lesson? She now has five tools and a question that needs four steps: list the files, search for a word, read one file, read another. Her hand-made loop needs a `for`, a list of messages, a lookup from tool name to function and a check for when to stop. It is not hard, but she would write it again for every project. `create_agent` is that loop, written once, tested by many people, and ready to use.

### create_agent
`create_agent` comes from `langchain.agents`. The parameters you will use:

| Parameter | What it does |
| --- | --- |
| `model` | The chat model (an object like ours), or a string such as `"provider:model-name"` |
| `tools` | The list of tools it may use. It can be empty |
| `system_prompt` | The agent's instructions, as text. Old tutorials call it `prompt`: that name is gone |
| `middleware` | A list of code that runs around the steps (the Middleware lesson and later) |
| `checkpointer` | Saves the conversation so the agent can remember (the Short-Term Memory lesson) |
| `response_format` | Makes the agent return typed data (the Structured Output lesson) |

There are more parameters, and the reference page lists them all. The function returns an agent object. You call it, you do not run a server.

### The loop it runs
The agent repeats these steps: call the model, and if the model asked for tools, run them and add the results as `ToolMessage`s. It stops when the model answers without asking for a tool. This is the same loop you did by hand, with the same messages.

### Calling the agent
The input is a dictionary with a list of messages under the key `"messages"`. The messages can be dictionaries or message objects:

    agent.invoke({"messages": [{"role": "user", "content": "your question"}]})

The result is also a dictionary, and `result["messages"]` holds the full list: your question, every tool request, every tool result and the final answer. The final answer is the content of the last message: `result["messages"][-1].content`.

### Watching the steps
`invoke` gives you only the end. To watch the work, use `agent.stream(input, stream_mode="updates")`. It gives you one chunk for each step, a dictionary like `{"model": {"messages": [...]}}` or `{"tools": {"messages": [...]}}`. The key is the name of the step (the model step or the tools step), and the value holds the new messages. Every message has a method `.pretty_print()` that shows it nicely. With `stream_mode="values"` you get the whole state after each step instead.

### The brake: recursion_limit
An agent can get stuck: for example, it keeps calling a tool that always fails. You set a limit with a second argument, the config:

    agent.invoke(input, config={"recursion_limit": 12})

Every step (a model call, or a run of tools) counts as one. When the limit is reached, LangChain raises `GraphRecursionError` (from `langgraph.errors`). Catch it and tell the user nicely. Always set your own limit. The Guardrails lesson shows middleware that limits the number of model calls and tool calls.

### Writing a system prompt
Keep it short and concrete: who the agent is, what to do first (for example, look before answering), where its facts must come from (only from the tools), and how long the answer should be. Do not write a long essay: a model follows a short, clear prompt better.

### Before the code
Teacher note: Ask this one question and wait: "What makes an agent stop and give its final answer?" Turn it into a multiple-choice question with these four options, in this order: A) It stops after exactly one tool call has finished. B) The model answers without asking for any tool. C) It stops when the user presses the Enter key. D) It stops when the recursion limit is set to one. (the right option is B; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(4) once). New: src/mylc/agent.py and scripts/run.py; config.py gets one new line (RECURSION_LIMIT). Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: agent.py is short on purpose, because create_agent does the work. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "How many tools will the agent use for this question?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. Then, if the learner's own goal (from set_dream_agent) fits, change SYSTEM_PROMPT in agent.py so it describes THEIR agent's job, and run it once with a question about that job. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The work is two small files. `src/mylc/agent.py` has one function, `build_agent`, that calls `create_agent` with the model from `get_model`, your tools and a short system prompt. `scripts/run.py` streams the steps and prints every message, so you can watch the loop. It also catches `GraphRecursionError`.

    python scripts/run.py "Where in the workspace folder is the function total_value defined, and what does it return?"

Read the printed messages from top to bottom: your question, the model asking for a tool, the tool's result, and at the end the answer. These are the same messages you built by hand in the Tools lesson.

New this lesson:
- `src/mylc/agent.py` (build_agent: the agent, in one short function)
- `scripts/run.py` (run the agent and print every step)
- `src/mylc/config.py` (one new line: RECURSION_LIMIT)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, ask a question that needs no tool: `python scripts/run.py "What is 12 times 12?"`. Does the agent use a tool? The loop ended at once, because the model asked for no tool.

Second, ask for something that does not exist: `python scripts/run.py "What is in the file secrets.txt?"`. Watch the tool return its hint and see what the agent does with it.

Third, set `RECURSION_LIMIT = 2` in `config.py` and run the first question again. The brake stops the agent before it finishes. Then set it back to 12. Think about why a limit protects your money and time.

### Before you go on
You now have a working agent: model, tools, system prompt and loop. It answers in text. The next lesson makes it answer in data.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What is the first job you want your own agent to do, and which tool does it need that we do not have yet?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
