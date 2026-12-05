# Lesson 7: Long-Term Memory

Goal: let your agent keep facts about a person across different conversations, using a store.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "RAG Foundations". Its goal, in the lesson's own words, is: "let your agent answer from your own documents: load them, cut them into chunks and search them by meaning." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Remembering people, not chats
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

On Monday, Meena chats with the agent and says she likes very short answers. On Tuesday she opens a new chat. A new thread is empty, so the agent writes long answers again, and she has to say it again. Short-term memory belongs to one thread. What she wants is memory that belongs to HER and survives every thread. That is **long-term memory**.

### The store
Long-term memory lives in a **store**. A store saves JSON documents (Python dictionaries). Each document sits under a **namespace** and a **key**:

- The **namespace** is a tuple of words, like a path of folders: `("memories", "asha")`.
- The **key** is a name inside the namespace, like a file name: `"a3f9c1"`.
- The **value** is a dictionary: `{"text": "likes short answers"}`.

`InMemoryStore` comes from `langgraph.store.memory`. Like `InMemorySaver`, it lives in the memory of the running program. For real use you pick a database-backed store, and the code around it does not change.

### The four store methods
- `store.put(namespace, key, value)` saves a document. Putting the same key again replaces it.
- `store.get(namespace, key)` returns one item, or `None` if there is none. The data is in `item.value`.
- `store.search(namespace, filter=..., query=..., limit=10)` returns a list of items from a namespace, 10 by default. With no `query` and no `filter`, it simply lists the namespace. A `query` ranks by meaning, but that needs the store to be set up with an embedding model, so this lesson only lists.
- `store.delete(namespace, key)` removes a document.

### Give the agent a store
Pass the store to `create_agent`:

    agent = create_agent(model, tools=tools, store=store, context_schema=Context)

### Context: who is calling?
The agent also needs to know WHO is talking. That is not a message. It is run-time information, and LangChain calls it **context**. You describe it with a small dataclass, pass it as `context_schema`, and give a value at each call:

    @dataclass
    class Context:
        user_id: str

    agent.invoke({"messages": [...]}, config, context=Context(user_id="asha"))

Context is not saved in the conversation. It is a fact about this call.

### Tools that read and write the store
A tool can reach the store through a special parameter, `runtime: ToolRuntime[Context]`. `ToolRuntime` comes from `langchain.tools`. LangChain fills the parameter in, and the model never sees it in the tool's arguments. Inside the tool you use:

- `runtime.store` for the store, the same one you gave to `create_agent`
- `runtime.context.user_id` for the context value

So a `remember` tool calls `runtime.store.put(...)` and a `recall` tool calls `runtime.store.search(...)`. The agent decides when to use them, like any tool.

### Put the user in the namespace
The user id goes inside the namespace, for example `("memories", user_id)`. This is a safety rule: a tool that reads `("memories", "asha")` can never return what is saved under `("memories", "ben")`, so users never see each other's memories. If every user shared one namespace, the agent could tell one person's private facts to another.

### Short-term and long-term side by side

| | Short-term memory | Long-term memory |
| --- | --- | --- |
| Holds | The messages of one conversation | Facts that outlive conversations |
| Saved by | A checkpointer | A store |
| Found with | `thread_id` in the config | A namespace and a key |
| Given to the agent with | `checkpointer=` | `store=` and `context_schema=` |

### Careful: memory is a risk too
Whatever the agent writes, it may read back and trust later. Save only short, useful facts, never secrets, and let the user see and delete what is stored. The Guardrails lesson returns to this.

### Before the code
Teacher note: Ask this one question and wait: "Why do we put the user id inside the namespace, for example ("memories", user_id)?" Turn it into a multiple-choice question with these four options, in this order: A) Because the store only accepts namespaces made of two parts. B) So each user's memories stay separate from every other user's. C) Because it makes every search run faster for all users. D) Because a key must always be a number, not a name. (the right option is B; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(7) once). New: src/mylc/memory/long_term.py (Context, make_store, save_note, load_notes), src/mylc/tools/memory.py (the remember and recall tools), scripts/long_term_demo.py and tests/test_long_term.py; src/mylc/agent.py changes (a build_memory_agent function and a system_prompt option). Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: long_term.py holds the helpers that talk to the store (they are plain functions, so a fake store can test them), and tools/memory.py wraps them as tools that use ToolRuntime. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "In the demo, will the same user know the fact in a NEW thread, and will the other user know it?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. After the tests, ask what ONE kind of fact their own agent (from set_dream_agent) should remember about a person, and change the remember tool's description in src/mylc/tools/memory.py so it asks for exactly that kind of fact. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The work has three parts. `src/mylc/memory/long_term.py` has the `Context` dataclass, `make_store`, and two plain helpers: `save_note` and `load_notes`. They only call `store.put` and `store.search`, so they are easy to test. `src/mylc/tools/memory.py` wraps them as the tools `remember` and `recall`, using `runtime: ToolRuntime[Context]`. `src/mylc/agent.py` gets a new function, `build_memory_agent`, that gives the agent the file tools, the memory tools, a store and the context type.

First the fast tests. A tiny fake store stands in for the real one, so they need no model and no key:

    pytest tests/test_long_term.py

Then the demo, which uses two threads for one user and a third thread for another user:

    python scripts/long_term_demo.py

New this lesson:
- `src/mylc/memory/long_term.py` (Context, the store and the note helpers)
- `src/mylc/tools/memory.py` (the remember and recall tools)
- `src/mylc/agent.py` (changed: `build_memory_agent`)
- `scripts/long_term_demo.py` (a new thread, and another user)
- `tests/test_long_term.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, read the last lines of the demo output, where it prints what is really in the store. Is that what you expected the agent to save? The agent chose the words. Think about when that is good and when it is risky.

Second, change `namespace_for` in `long_term.py` to return `("memories",)` for every user, and run the demo again. What does user "ben" now know about "asha"? Then put it back. This is why the user id lives in the namespace.

Third, in the demo, ask the agent to remember something that looks like a password. Does the agent save it? Nothing in the code stops it yet. The Guardrails lesson adds guardrails for this.

### Before you go on
Your agent now has two kinds of memory: the conversation (a checkpointer and a thread id) and facts about a person (a store, a namespace and context). The next lessons give it knowledge from your own documents.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which three facts would your own agent save about a person, and which kind of fact should it never save?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
