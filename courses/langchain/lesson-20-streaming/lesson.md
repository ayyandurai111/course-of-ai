# Lesson 20: Streaming

Goal: show the answer to the user while it is being written, and report progress while tools work.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Testing". Its goal, in the lesson's own words, is: "test your agent without a real model, and score it on a set of questions." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Do not make people stare at a blank screen
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

A customer asks the shop's assistant a question, and for twenty seconds the screen shows nothing, because the agent is searching, reading and writing. The customer thinks it is broken and closes the page. The agent was not slow. It just said nothing. **Streaming** shows what is happening as it happens: the answer appears word by word, and progress appears while a tool works. The total time is the same, but the wait feels much shorter.

LangChain agents run on LangGraph, so they share its streaming. There are two layers.

### Layer 1: stream modes (the classic way)
`agent.stream(input, config, stream_mode=...)` gives you chunks while the agent runs. The `stream_mode` says what the chunks hold:

| `stream_mode` | Each chunk is |
| --- | --- |
| `"values"` | The whole state after every step |
| `"updates"` | Only what each step changed, as `{step name: update}` (you used this in the Your First Agent lesson) |
| `"messages"` | A pair `(piece of the model's text, metadata)`: the model's words as they are written |
| `"custom"` | Anything you send yourself from inside a tool |

You can pass a **list** of modes. Then every item is a pair `(mode, chunk)`, and you check the mode to know what you got.

### Progress from inside a tool
A slow tool can report its progress. Inside the tool you call `get_stream_writer()` (from `langgraph.config`), which gives you a function. Each message you pass to it appears in the `"custom"` stream, for example `writer("scanned notes.md")`. Outside a streaming run there is no writer, so a careful tool handles that case and stays quiet.

### Layer 2: event streaming (recommended for new apps)
In LangChain 1.3 and newer, `agent.stream_events(input, version="v3")` returns a **run object with typed projections**, instead of one stream you have to sort by mode. Each projection can be read on its own:

| Projection | What it gives you |
| --- | --- |
| `stream.messages` | One message stream for each model call |
| `message.text` | The text of that message, in small pieces (deltas) as they arrive |
| `message.tool_calls` | The tool calls of that message, as they are formed |
| `stream.values` | Snapshots of the agent's state |
| `stream.output` | The final state of the agent |
| `stream.subagents` | The runs of named subagents inside a supervisor |

Two helpers: `stream.interleave("messages", "tool_calls", "values")` lets you read several projections in one loop (it gives `(name, item)` pairs), and the async twin of the method is `astream_events`. Event streaming can also take your own transformers for custom projections. The documentation recommends event streaming for most apps and frontends, and says the older `stream_mode` way still works.

### Things to remember
- Print with `flush=True`, or the terminal waits for a full line.
- A model call that only asks for a tool has **no text**, so a stream of messages can contain empty ones.
- In a web app you send each piece to the browser as it arrives (for example with server-sent events or a websocket), and the browser appends it. The stream is the same.
- Streaming and guardrails need care together: a filter that runs after the model finishes cannot take back words that were already shown, so test your own setup.

### Before the code
Teacher note: Ask this one question and wait: "Which stream_mode gives you the model's words one piece at a time, while they are written?" Turn it into a multiple-choice question with these four options, in this order: A) values: the full state after every step B) messages: pairs of a text piece and its metadata C) updates: what each step changed D) custom: data your own tool sends (the right option is B; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(20) once). New: src/mylc/streaming.py (text_of and format_chunk), src/mylc/tools/progress.py (a slow tool that reports progress), scripts/stream_tokens.py (event streaming), scripts/stream_modes.py (several classic modes at once) and tests/test_streaming.py. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: stream_tokens.py uses stream_events with version v3 and falls back to the classic messages mode if the installed LangChain is older, and stream_modes.py reads (mode, chunk) pairs and prints each mode in its own style. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "Which of the three modes (updates, messages, custom) will print the words of the final answer one by one?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. If stream_events or a projection name differs in the learner's version, read the error together and check the event streaming page of the official docs; the classic stream_modes.py always works. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code has four parts. `src/mylc/streaming.py` has two helpers: `text_of` (it gets text out of a message, which can be a string or a list of blocks) and `format_chunk` (a printable line for an update or a progress message). `src/mylc/tools/progress.py` is a tool, `scan_workspace`, that counts the words in the workspace and reports each file through the stream writer. `scripts/stream_tokens.py` shows the answer as it is written, with event streaming. `scripts/stream_modes.py` asks for `updates`, `messages` and `custom` at the same time.

    pytest tests/test_streaming.py
    python scripts/stream_tokens.py "Which Python files are in the workspace, and what does each one do?"
    python scripts/stream_modes.py

New this lesson:
- `src/mylc/streaming.py` (helpers for printing a stream)
- `src/mylc/tools/progress.py` (a tool that reports progress)
- `scripts/stream_tokens.py` and `scripts/stream_modes.py` (two ways to stream)
- `tests/test_streaming.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, run `stream_tokens.py` with a question that needs a tool. Notice the first model call has no words: it only asks for the tool. Then the answer streams.

Second, run `stream_modes.py` and read the output. Find the three kinds of lines: the steps, the progress from the tool, and the words of the answer. Which one tells a user that something is happening, even when the model is silent?

Third, in `stream_modes.py`, remove `"custom"` from the list of modes. What disappears? The tool still writes progress, but nobody listens.

### Before you go on
Your agent now talks while it works. The next lesson is about trusting it: tests that run without a real model, and a set of questions that scores it.

Teacher note: Before you call ship_and_next, ask this one question and wait: "In your own agent's job, which step takes the longest, and what would you show the user while they wait?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
