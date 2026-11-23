# Lesson 16: Streaming: Show Progress While It Works

Goal: show the agent's answer word by word while it is written, and put split-up tool calls back together.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Production, Deployment, and the Future". Its goal, in the lesson's own words, is: "make the agent safe to run for other people while you are not watching, and look at where this field is going." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Twenty-five seconds of silence
Teacher note: Tell it as a story. Then ask the learner: "Does streaming make the answer arrive faster?" Wait. The honest answer is no, so let them think about why it still matters.

Say a person asks an agent a question and the screen stays empty. After 10 seconds they wonder if it crashed. After 25 seconds they press refresh, and the work is lost. The agent was fine. It was only quiet.

With **streaming**, the model sends its answer in small pieces while it writes, and your program prints each piece at once. The full answer takes the same time. But the first word comes after a second, not after twenty-five, and the person can see that something is happening.

### Pieces, not one block
A normal call returns one finished answer. A streamed call returns many small chunks. Most chunks carry a few words. But tool calls also arrive in pieces: first the id and the tool name, then the arguments a few characters at a time (`{"pa`, then `th": "."}`). You must not run the tool until all the pieces are here, so the code collects them and builds the same kind of answer a normal call gives.

### What to stream, and what not
Stream when a person is watching. Do not stream helper agents, background workers or evaluation runs, because nobody reads that output and it only makes the logs messy.

**Streaming changes how waiting feels. It does not change how long the work takes.**

### Before streaming
Teacher note: Ask this one question and wait: "If streaming does not make the full answer come faster, why do we use it?" A good answer: The first word arrives sooner, so the person can see that something is happening. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(16) once). New: src/minihar/streaming.py (collect_stream, ask_model, STREAM, LAST_STREAMED). Changed: src/minihar/loop.py (it calls streaming.ask_model, and main checks LAST_STREAMED) and src/minihar/evals/runner.py (turns streaming off for test runs). (The background worker you build in the last lesson keeps it off too.) Read the learner's own src/minihar/streaming.py from their project folder with your own file tools (never call get_code once per file) and walk through collect_stream in small parts: the text, the usage chunk, and the tool call pieces. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder. Ask the learner to predict what they will see, then give the command. Never say it worked until they tell you what they saw.

The work is in `collect_stream`, in the new file `src/minihar/streaming.py`. Talking to the model in pieces is its own job, so it gets its own file, and the loop just calls `streaming.ask_model`. It reads the chunks one by one. For text, it prints the piece at once and adds it to the answer. For tool calls, it keeps a small record for each call (found by its `index`) and adds each piece of the arguments to the end. At the end it returns an object that looks exactly like a normal reply, so the rest of the loop does not change.

Token counts are the tricky part. A streamed call can send a last chunk with the token counts, but only when you ask for it (`stream_options`), and a provider may not support it. The code uses the count when it comes. If not, it makes a rough guess (about 4 characters for one token) so a token budget, like the one you add in the last lesson ("Production, Deployment, and the Future"), still works. Check the provider's documentation, because this can change.

The function `ask_model` streams only for the lead agent. In `main` (in `src/minihar/loop.py`), the answer is printed only if it was not already streamed, so you never see it twice.

    python scripts/run.py "Tell me what is in the workspace folder, and what each file does."

Watch the answer appear a few words at a time. Then look at the step lines and the token count at the end.

New this lesson:
- `src/minihar/streaming.py` (collect_stream and ask_model; the loop and the evals runner changed by a few lines)

## Step 3: Break it
Teacher note: One test at a time. The teacher makes edits and restores them. Make sure the learner connects the second test to why the pieces must be collected first. Ask what they expect before each test and wait.

First, turn streaming off and compare the feeling:

    MINIHAR_STREAM=0 python scripts/run.py "Tell me what is in the workspace folder, and what each file does."

The answer is the same. When does the first word arrive?

Second, ask your teacher to print every raw piece of one tool call as it arrives. You will see the arguments come in fragments that are not valid JSON on their own. Why would running the tool on the first fragment be a bug?

Third, press Ctrl+C in the middle of a streamed answer. What is left on the screen, and what was saved? A partly written answer is not a finished one. Think about why a long job should save its work as it goes. The last lesson, "Production, Deployment, and the Future", builds exactly that.

### Before you go on
Streaming is about the person, not the model. Use it when someone is watching, and keep it off for jobs that run alone.

Teacher note: Before you call ship_and_next, ask this one question and wait: "When your agent is busy, what would you like the person to see on the screen?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
