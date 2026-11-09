# Lesson 21: Agentic RAG

Goal: Let the app decide how to search, and say "I don't know" when it still finds nothing.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Facts, Tables and Graphs". Its goal, in the lesson's own words, is: "Search table rows, and answer questions that need two facts joined together." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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
Teacher note: Ask this one question and wait: "Why not use the agent for every question?" A good answer: Every decision is a model call, so it costs more, waits longer and has more ways to fail. Use it only where plain RAG gets answers wrong. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Run the agent
Teacher note: Call get_lesson_code(21). New: `src/rag/agents/agent.py` (`route`, plan, grade, `gather`) and `scripts/ask_agent.py`. Ask what route the learner expects, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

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

Teacher note: Before you call save_progress, ask this one question and wait: "Which question from your users needs more than one search?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
