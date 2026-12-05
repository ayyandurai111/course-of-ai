# Lesson 6: Short-Term Memory

Goal: make your agent remember a conversation, using a checkpointer and a thread id.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Long-Term Memory". Its goal, in the lesson's own words, is: "let your agent keep facts about a person across different conversations, using a store." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The agent that forgets
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Meet Meena, who owns Northwind Outfitters, a shop for camping gear. She chats with the agent from the Your First Agent lesson. She writes "My name is Meena and I own the shop." and the agent answers kindly. Her next message is "Which of my files is the longest?". The agent answers, but when she asks "Do you remember my name?", it says no. She is surprised: it is the same program, the same window. But in the Models and Messages lesson you saw why: every call stands alone. An agent does the same. Each `invoke` is a new run that starts with only the messages you send.

**Short-term memory** is the fix: the agent keeps the messages of a conversation, and the next call continues from them.

### Where the memory lives: state
A LangChain agent keeps its messages inside its **state**. The state is the data the agent carries from step to step: the list of messages, and anything else you add. Short-term memory is that state, saved between calls. It is "short-term" because it belongs to one conversation.

### The checkpointer
To save the state, you give the agent a **checkpointer**. It saves the state after every step (a model call, a tool run), so the conversation can be picked up again later. In code it is the `checkpointer` parameter of `create_agent`:

    agent = create_agent(model, tools=tools, checkpointer=InMemorySaver())

`InMemorySaver` comes from `langgraph.checkpoint.memory`. It keeps everything in the memory of your running program, so the conversations are gone when the program stops. That is fine for learning. For a real product you use a checkpointer that saves to a database, and the LangGraph documentation lists several. You change only that one line.

### The thread id: which conversation?
A checkpointer can hold many conversations, so each call must say which one. A conversation is called a **thread**, and you name it with a `thread_id` in the config, which is the second argument of `invoke` (and of `stream`):

    config = {"configurable": {"thread_id": "chat-1"}}
    agent.invoke({"messages": [...]}, config)

The same `thread_id` continues the same conversation. A new `thread_id` starts a new, empty one, and the threads never mix. Think of a thread like one email conversation: replies stay inside it. A real app often uses a user id, a session id or a ticket number as the thread id. If you set a checkpointer but forget the thread id, LangGraph cannot know which conversation to load, so expect an error that asks for it.

### Looking inside: get_state
`agent.get_state(config)` returns a snapshot of the saved state of one thread. Its `.values["messages"]` is the full list of messages. It is the best way to see what the agent remembers and how big it has become.

### The history keeps growing
Every turn adds messages, and tool calls add more. A long thread can grow bigger than the model's **context window** (the most text it can read at once), and then calls get slow, costly, or fail. The usual cures are to trim old messages, delete some, or summarize them. The Context Engineering lesson does this with middleware. You can also store extra fields in the state with `state_schema`, a class built on `AgentState`, for example a `user_id`.

### Before the code
Teacher note: Ask this one question and wait: "What does the agent need so that its next invoke call continues the same conversation?" Turn it into a multiple-choice question with these four options, in this order: A) A bigger max_tokens value, so the model can hold the whole chat. B) A new agent object created fresh for every single message. C) A longer system prompt that repeats all the earlier messages. D) A checkpointer, and the same thread_id in the config of every call. (the right option is D; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(6) once). New: src/mylc/memory/short_term.py (make_checkpointer and thread_config), scripts/memory_demo.py, scripts/chat_agent.py and tests/test_memory.py. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: short_term.py has two tiny functions, and the agent itself did not change: it already accepts a checkpointer through build_agent. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "In the demo, will thread 'b' know the name that was told in thread 'a'?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. Then tell the learner that /new in chat_agent.py starts a new thread. After the tests, let the learner chat for a few turns with python scripts/chat_agent.py and type /history to see the message count grow. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is small, because the agent already passes extra options on to `create_agent`. `src/mylc/memory/short_term.py` has `make_checkpointer` (it makes the `InMemorySaver`) and `thread_config` (it builds the config with the thread id). `scripts/memory_demo.py` runs two threads side by side and prints what each one remembers. `scripts/chat_agent.py` is a small chat program: it keeps one thread going, `/new` starts a new one, and `/history` shows how many messages are saved.

First the fast test, which needs no model and no key:

    pytest tests/test_memory.py

Then the demo:

    python scripts/memory_demo.py

New this lesson:
- `src/mylc/memory/short_term.py` (the checkpointer and the thread config)
- `scripts/memory_demo.py` (two threads side by side)
- `scripts/chat_agent.py` (a chat that remembers until you type /new)
- `tests/test_memory.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, take the checkpointer away: in `scripts/memory_demo.py`, change `build_agent(checkpointer=make_checkpointer())` to `build_agent()` and run it. What happens, and what does the error or the answer tell you about where memory comes from? Then put it back.

Second, start `python scripts/chat_agent.py`, tell it your name, then type `/new` and ask for your name. The old thread still exists, but you left it. Think about what you would use as a thread id in a real app.

Third, chat for ten turns and type `/history` now and then. Count how the number of messages grows, and notice that tool calls count too. What will happen after a thousand turns?

### Before you go on
Your agent now remembers one conversation, as long as the program is running. But when a new thread starts, it knows nothing about the person. The next lesson, "Long-Term Memory", gives it a place to keep facts across conversations.

Teacher note: Before you call ship_and_next, ask this one question and wait: "In your own agent's job, what would a thread be: one customer, one ticket, one day, or something else, and why?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
