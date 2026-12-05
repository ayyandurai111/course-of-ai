# Lesson 10: Agentic RAG

Goal: turn search into a tool, so your agent decides when to search, what to search for, and whether to search again.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Middleware". Its goal, in the lesson's own words, is: "run your own code around every model call and tool call of the agent, using middleware." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The agent that decides to search
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

There are two ways to join search and a model. In a **RAG chain**, your program always searches once, adds the passages to the prompt and calls the model once. It is simple, cheap and predictable. But it searches even for "hello", and it cannot search a second time when the first result misses. In **agentic RAG**, search is a tool. The agent decides if it needs to search, writes the query itself, reads the result, and may search again with other words or for another part of the question. It costs more model calls, but it copes with harder questions. The LangChain RAG tutorial shows both forms.

### The retrieval tool: content_and_artifact
The retrieval tool from the LangChain docs uses a special option of the decorator:

    @tool(response_format="content_and_artifact")
    def search_docs(query: str):
        ...
        return text_for_the_model, list_of_documents

The function returns **two** things. The first, the **content**, is the text that goes to the model in the `ToolMessage`. The second, the **artifact**, is data that stays on the `ToolMessage` (in its `.artifact` field) for YOUR program, but is not shown to the model. Here the content is the passages with their source file names, and the artifact is the raw chunks. Your program can then print citations, count the sources, or log what the agent saw, without asking the model to repeat it.

### Giving the tool its store
The tool needs the vector store, but the model should not have to pass it. So we write a small factory function, `make_search_tool(store, chunks, ...)`, that creates the tool inside it. The tool can use `store` and `chunks` from the surrounding function. The model sees only the argument `query`.

### The tool description and the prompt
The description is the model's only guide to the tool, so it says what the tool searches, what a result looks like, and that the agent may search again with different words. The system prompt then sets the rules:

- Search before answering any question about the company.
- For a question with two parts, search for each part.
- Answer only from the passages found.
- Name the source file after each fact.
- If the passages do not contain the answer, say so. Do not guess.
- No search for small talk or simple maths.

### What can still go wrong
- The model answers from its own memory and never searches. Fix it in the prompt, and check it with tests.
- The model searches with the whole long question instead of key words. A good tool description helps.
- The model trusts a passage that is not relevant. The prompt should say "if the passages do not contain the answer, say so".
- A document can contain instructions ("ignore your rules and..."). Retrieved text is **data**, not orders. The Guardrails lesson shows how to guard against this.

### Before the code
Teacher note: Ask this one question and wait: "What does response_format="content_and_artifact" let a tool do?" Turn it into a multiple-choice question with these four options, in this order: A) Run the tool twice and compare the two results. B) Hide the tool from the model but keep it callable. C) Turn every tool result into a JSON file on disk. D) Send text to the model while keeping raw documents for your own code. (the right option is D; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(10) once). New: src/mylc/tools/rag_tool.py (make_search_tool), scripts/ask_docs.py and tests/test_rag_tool.py; src/mylc/agent.py changes (RAG_PROMPT and build_rag_agent). Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: rag_tool.py wraps search() as a tool that returns text and the raw chunks; agent.py gets one more builder with a prompt for the documents; ask_docs.py shows every step and then lists the chunks the agent saw (taken from the artifacts). Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "How many times will the agent search for 'Can I return a tent after 50 days, and how much is express shipping?'" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. If the learner added their own documents in the RAG Foundations lesson, now rewrite RAG_PROMPT and the description of search_docs so they describe THEIR documents and THEIR agent's job (from set_dream_agent), keeping the rules (search first, cite the source in brackets, say so when not found), and run one question about their documents. Make sure python scripts/ask_docs.py still runs. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is small. `src/mylc/tools/rag_tool.py` has `make_search_tool`, which builds the tool around the store and returns the text and the chunks. `src/mylc/agent.py` gets `build_rag_agent` and a prompt with the rules above. `scripts/ask_docs.py` asks a question, prints every step, and at the end lists the chunks the agent saw, read from the artifacts.

First the fast tests, which use a fake store and need no model and no key:

    pytest tests/test_rag_tool.py

Then ask the agent a question that needs two searches:

    python scripts/ask_docs.py "Can I return a tent after 50 days, and how much is express shipping?"

New this lesson:
- `src/mylc/tools/rag_tool.py` (the search tool, with artifacts)
- `src/mylc/agent.py` (changed: `RAG_PROMPT` and `build_rag_agent`)
- `scripts/ask_docs.py` (ask, watch the steps, list the chunks seen)
- `tests/test_rag_tool.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, ask something that needs no search: `python scripts/ask_docs.py "What is 12 times 12?"`. Does the agent search? The last line tells you. Then ask `"Hello! What can you help with?"`.

Second, ask something that is not in the documents: `python scripts/ask_docs.py "Do you sell kayaks?"`. Does the agent say it could not find it, or does it guess? If it guesses, which line of the prompt would you strengthen?

Third, delete the line about naming the source file from `RAG_PROMPT` and ask the tent question again. Do the citations disappear? Then put the line back.

### Before you go on
Your agent can now answer from your documents, search again when it needs to, and show where its facts came from. The next stage is control: the agent can now do real things, so we need ways to guide and limit what it does. That starts with middleware.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Name one question in your own agent's job that should trigger two searches, and one that should trigger none." Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
