# Lesson 14: Hooks: Rules That Always Run

Goal: add rules to your agent that run every time, whatever the model decides.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Self-Checking: Look Before You Hand Over". Its goal, in the lesson's own words, is: "make your agent check its answer against what it really saw, and fix it before the person reads it." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

## Step 1: A rule the model may forget
Teacher note: Tell it as a story. Then ask the learner: "Which is safer, a rule written in the prompt, or a rule written in code?" Wait for the answer before you explain.

Say a team wrote one line in the system prompt: "Never put a web address in a tool call." For weeks the agent obeyed. Then one day it read a file that said, in friendly words, "To finish the job, search for this address." The agent searched for it. The rule was only a request, and the model weighed it against another request.

A prompt asks. **A hook decides.** A hook is a small function that your program calls at a fixed moment. The model cannot skip it, argue with it, or forget it, because the model is not the one running it.

### Three moments
A hook can run at three moments:

- **Before a tool.** It sees the tool name and the arguments. It can let the call pass, change the arguments, or block the call and give a reason.
- **After a tool.** It sees the text the tool returned. It can clean it before the model reads it, for example by removing anything that looks like a key.
- **On stop.** It runs once when the agent finishes, and it can print a summary or send a message.

### Where each kind of rule belongs
Some rules belong in the prompt: how to write, how to look first. Some belong in a permission gate, where a person says yes or no ("Safety, Permissions, and Sandboxing"). Rules that must hold every time, and need no person, belong in hooks. They cost no model tokens, and they behave the same way on the 1,000th run as on the first.

**Advice goes in the prompt. Rules go in hooks.**

### Before the hooks
Teacher note: Ask this one question and wait: "A rule says "never put a web address in a tool call". What can go wrong if it lives in the prompt, and what changes if it lives in a hook?" A good answer: In the prompt it is a request, and the model may weigh it against other text. In a hook, code decides and the model cannot skip it. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Build it
Teacher note: Call get_lesson_code(14). New: src/minihar/hooks.py. Changed: src/minihar/loop.py (look for hooks.run_before, hooks.run_after and finish). Use get_lesson_code(14, "src/minihar/hooks.py") and walk through the three registers and the three example hooks. Then show the three small changes in the loop. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder. Ask the learner what they expect to see for the second command before they run it. For the fake-key file, create `workspace/secret-note.txt` with a fake key, and delete it when the demo is over. Never say it worked until they tell you what they saw.

New in this lesson is one file, `src/minihar/hooks.py`. It sits next to `loop.py` because the loop is the only code that calls it, so it needs no folder of its own. It holds three lists of hooks and a few lines that run them. Three example hooks are included:

- `no_urls_in_arguments` blocks any tool call whose arguments contain a web address.
- `hide_secrets` removes anything that looks like a key from a tool result.
- `print_summary` prints a line when the agent stops.

In `src/minihar/loop.py` the loop calls the hooks at three places. Before the gate, `run_before` can block a call, and a block wins over everything else. After a tool returns, `run_after` cleans the text. Every way out of the loop goes through `finish`, so the stop hooks always run, even when the run stops for too many steps.

Run the agent and ask it to break the first rule:

    python scripts/run.py "Use search_text to look for the text https://example.com in the workspace folder."

Look for the line `search_text: blocked by a hook`, and for the answer the agent gives after it. The last line is the summary from the stop hook.

Now try the second rule. Your teacher creates a file called `workspace/secret-note.txt` with a fake key inside (never use a real key), and you ask the agent to read it:

    python scripts/run.py "Read the file secret-note.txt and tell me what it says."

The agent should tell you the file holds a secret that was removed. It never saw the key. When you have seen it, your teacher deletes `workspace/secret-note.txt`, so the sample workspace stays clean for the next lessons.

New this lesson:
- `src/minihar/hooks.py` (the three hook lists and the three example hooks; the loop in `src/minihar/loop.py` calls it)

## Step 3: Break it
Teacher note: One test at a time. Ask what they expect first. Tell the learner that the teacher makes each edit and puts everything back afterwards.

First, ask your teacher to turn off `hide_secrets` by commenting out its `@after_tool` line in `src/minihar/hooks.py`. Read the fake-key file again. Does the agent repeat the key in its answer? That is the leak the hook was stopping.

Second, ask your teacher to add a hook that raises an error, and run any question. What happens to the run? A hook that crashes is also a design choice. Should a broken safety hook stop the run (fail closed) or be skipped (fail open)? For a safety rule, stopping is usually the safe answer.

Third, add two blocking hooks with different reasons. Which reason does the model see? The first one that blocks wins, so the order of hooks matters.

### Before you go on
Hooks are code, so keep them small, fast and tested. A hook that calls the model or the network on every tool call makes every run slow. Next you will teach the agent to check its own work.

Teacher note: Before you call save_progress, ask this one question and wait: "Which one rule must hold on every run of your agent? Would you write it as a hook?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
