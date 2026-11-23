# Lesson 21: Agentic RAG

Goal: Let the app decide how to search, and say "I don't know" when it still finds nothing.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Facts, Tables and Graphs". Its goal, in the lesson's own words, is: "Search table rows, and answer questions that need two facts joined together." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: One search for every question
Teacher note: Tell the story. Ask the learner which kind of question needs more than one search. Wait.

A customer writes: "Compare the tent return rule with the shoe return rule." Plain RAG searches once. It may find the tent rule and miss the shoes. A greeting like "hello" does not need a search at all.

### Route, plan, check
An agent makes small decisions before it answers. **Route:** none (just chat), single (one lookup) or multi (several facts). **Plan:** for multi, split the question into 2 or 3 simple ones. **Grade:** do the chunks found really answer the question? If not, rephrase and search again, at most `MAX_STEPS = 3` times. If still nothing, say "I don't know". This is called failing closed.

**Every decision is a model call, so an agent costs more, is slower, and has more ways to fail. Use it only where plain RAG gets answers wrong.**

### An example, step by step
The question: "Compare the tent return rule with the shoe return rule."
Route: multi, because it needs two facts.
Plan: two small questions, "tent return rule" and "shoe return rule".
Search: each small question is searched.
Grade: do the chunks really answer it? If not, rephrase and search again, up to 3 times.
Answer: from all the chunks together, or "I don't know" if the facts are not there.

### When not to use it
For simple questions, plain RAG is faster and cheaper. Use an agent for comparisons and for questions with several parts.

### Before the agent
Teacher note: Ask this one question and wait: "Why not use the agent for every question?" A good answer: Every decision is a model call, so it costs more, waits longer and has more ways to fail. Use it only where plain RAG gets answers wrong. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Run the agent
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(21) once). New: `src/rag/agents/agent.py` (`route`, plan, grade, `gather`) and `scripts/ask_agent.py`. Ask what route the learner expects, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/ask_agent.py "Compare the tent return rule with the shoe return rule"

It prints the route, any rephrase steps, the answer, and how many chunks it used. With your own documents, your teacher picks a comparison question from them. Run it without caching worries: the agent calls `retrieve` directly.

### A package for the agent
The agent gets its own package, `src/rag/agents/`. An agent decides what to do next, instead of following a fixed path, and that deserves a place of its own.

New this lesson:
- `scripts/ask_agent.py` (a command you run)
- `src/rag/agents/agent.py` (the agent)

### Break it
Teacher note: One at a time. Ask for a guess.

First, set `MAX_STEPS = 1` and ask a hard question. Second, send a greeting such as "hello". The route should be none. Third, ask something your documents do not cover and watch the rephrase steps end in "I don't know".

You now have a full RAG app. The next lessons add new kinds of data and safety.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which question from your users needs more than one search?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
