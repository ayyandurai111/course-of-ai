# Lesson 21: Agentic RAG

Goal: Let the app decide how to search, and say "I don't know" when it still finds nothing.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we build the agent and try a comparison question now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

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
