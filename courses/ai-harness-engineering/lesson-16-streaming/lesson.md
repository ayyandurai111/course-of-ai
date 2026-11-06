# Lesson 16: Streaming: Show Progress While It Works

Goal: show the agent's answer word by word while it is written, and put split-up tool calls back together.

## Step 1: Twenty-five seconds of silence
Teacher note: Tell it as a story. Then ask the learner: "Does streaming make the answer arrive faster?" Wait. The honest answer is no, so let them think about why it still matters.

Say a person asks an agent a question and the screen stays empty. After 10 seconds they wonder if it crashed. After 25 seconds they press refresh, and the work is lost. The agent was fine. It was only quiet.

With **streaming**, the model sends its answer in small pieces while it writes, and your program prints each piece at once. The full answer takes the same time. But the first word comes after a second, not after twenty-five, and the person can see that something is happening.

### Pieces, not one block
A normal call returns one finished answer. A streamed call returns many small chunks. Most chunks carry a few words. But tool calls also arrive in pieces: first the id and the tool name, then the arguments a few characters at a time (`{"pa`, then `th": "."}`). You must not run the tool until all the pieces are here, so the code collects them and builds the same kind of answer a normal call gives.

### What to stream, and what not
Stream when a person is watching. Do not stream helper agents, background workers or evaluation runs, because nobody reads that output and it only makes the logs messy.

**Streaming changes how waiting feels. It does not change how long the work takes.**

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we add streaming now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Build it
Teacher note: Call get_lesson_code(16). New: src/minihar/streaming.py (collect_stream, ask_model, STREAM, LAST_STREAMED). Changed: src/minihar/loop.py (it calls streaming.ask_model, and main checks LAST_STREAMED) and src/minihar/evals/runner.py (turns streaming off for test runs). (The background worker you build in the last lesson keeps it off too.) Use get_lesson_code(16, "src/minihar/streaming.py") and walk through collect_stream in small parts: the text, the usage chunk, and the tool call pieces. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder. Ask the learner to predict what they will see, then give the command. Never say it worked until they tell you what they saw.

The work is in `collect_stream`, in the new file `src/minihar/streaming.py`. Talking to the model in pieces is its own job, so it gets its own file, and the loop just calls `streaming.ask_model`. It reads the chunks one by one. For text, it prints the piece at once and adds it to the answer. For tool calls, it keeps a small record for each call (found by its `index`) and adds each piece of the arguments to the end. At the end it returns an object that looks exactly like a normal reply, so the rest of the loop does not change.

Token counts are the tricky part. A streamed call can send a last chunk with the token counts, but only when you ask for it (`stream_options`), and a provider may not support it. The code uses the count when it comes. If not, it makes a rough guess (about 4 characters for one token) so a token budget, like the one you add in the last lesson ("Production, Deployment, and the Future"), still works. Check the provider's documentation, because this can change.

The function `ask_model` streams only for the lead agent. In `main` (in `src/minihar/loop.py`), the answer is printed only if it was not already streamed, so you never see it twice.

    python scripts/run.py "Tell me what is in the workspace folder, and what each file does."

Watch the answer appear a few words at a time. Then look at the step lines and the token count at the end.

New this lesson:
- `src/minihar/streaming.py` (collect_stream and ask_model; the loop and the evals runner changed by a few lines)

## Step 3: Break it
Teacher note: One test at a time. The teacher makes edits and restores them. Make sure the learner connects the second test to why the pieces must be collected first.

First, turn streaming off and compare the feeling:

    MINIHAR_STREAM=0 python scripts/run.py "Tell me what is in the workspace folder, and what each file does."

The answer is the same. When does the first word arrive?

Second, ask your teacher to print every raw piece of one tool call as it arrives. You will see the arguments come in fragments that are not valid JSON on their own. Why would running the tool on the first fragment be a bug?

Third, press Ctrl+C in the middle of a streamed answer. What is left on the screen, and what was saved? A partly written answer is not a finished one. Think about why a long job should save its work as it goes. The last lesson, "Production, Deployment, and the Future", builds exactly that.

### Before you go on
Streaming is about the person, not the model. Use it when someone is watching, and keep it off for jobs that run alone.
