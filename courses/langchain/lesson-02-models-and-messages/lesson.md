# Lesson 2: Models and Messages

Goal: talk to a model through LangChain, and learn exactly what goes in (messages and parameters) and what comes back.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Tools". Its goal, in the lesson's own words, is: "give the model tools by writing them with the @tool decorator, then run one tool call by hand to see what an agent loop does." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: One call, no memory
Teacher note: Tell the story first. Then teach the names and parameters one block at a time, in plain words. A short example line is fine here, but the full code comes in step 2. Make sure the learner understands the last block (each call is separate), because the question is about it. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Here is a bug that is not a bug. A learner opens a small chat program she wrote. She types "My name is Ravi." and the model answers kindly. Then she types "What is my name?" and the model says it does not know. She is sure it is a bug. It is not. Her program made two separate calls, and a call has no memory of any other call.

This lesson is about the call itself: how to get a model, what you send, what you get back, and which method to use.

### Getting a model
LangChain gives you two ways to get a chat model.

**The provider class.** Every provider package has a class whose name starts with `Chat`. For NVIDIA it is `ChatNVIDIA`, from the package `langchain_nvidia_ai_endpoints`. You write the model name and the parameters yourself:

    ChatNVIDIA(model="model-name", temperature=0.2, max_tokens=512)

**The universal function.** `init_chat_model` (from `langchain.chat_models`) makes a model for any provider whose package is installed. You give it the model name, and the provider either inside the name (`"provider:model-name"`) or in the argument `model_provider`:

    init_chat_model("model-name", model_provider="provider", temperature=0.2)

Both return the same kind of object, so the rest of your program does not care which one made it. We use `ChatNVIDIA` directly, because NVIDIA is our provider. Use `init_chat_model` when you want to switch providers by changing a string.

### Parameters
These are the standard parameters of a chat model:

| Parameter | What it does |
| --- | --- |
| `model` | The model's name. Required. |
| `api_key` | The key for the provider. Usually read from an environment variable instead. We use `NVIDIA_API_KEY`. |
| `temperature` | How random the answers are. Lower is steadier, higher is more varied. |
| `max_tokens` | The longest answer the model may write. A **token** is a small piece of text, about a short word or part of a word. |
| `timeout` | How many seconds to wait for an answer before giving up. |
| `max_retries` | How many times to try again after a failed request. The documentation gives 6 as the default, with waiting time that grows between tries. |

Not every provider supports every parameter, so check the reference page of the class you use. We pass `model`, `temperature` and `max_tokens` to `ChatNVIDIA`.

### Messages: what you send
A model takes **messages**. A message has a role and content. Import them from `langchain.messages`:

| Message | Role |
| --- | --- |
| `SystemMessage` | Instructions for the model: who it is, how to answer |
| `HumanMessage` | What the user says |
| `AIMessage` | What the model said before |
| `ToolMessage` | The result of a tool (the next lesson) |

A conversation is a list of messages: `[SystemMessage(...), HumanMessage(...)]`. Two shortcuts work everywhere: a plain string means one `HumanMessage`, and a dictionary like `{"role": "user", "content": "Hello"}` means the same as the message object.

### The reply: what you get back
A model call returns an `AIMessage`. These parts matter:

- `.content` is the text of the answer.
- `.tool_calls` is a list of tools the model asked for (empty when it just answers). The next lesson uses it.
- `.usage_metadata` holds the token counts: `input_tokens`, `output_tokens` and `total_tokens`. It is `None` if the provider sent no counts.
- `.response_metadata` holds extra facts from the provider, such as `finish_reason`. The value `"length"` means the answer was cut off by `max_tokens`.

### Four ways to call a model
All of these are methods on the model:

- **`invoke(input)`** sends the input and waits for the full answer. It returns one `AIMessage`.
- **`stream(input)`** gives you the answer in small pieces while it is written. It returns an iterator of `AIMessageChunk` objects, and each chunk has a `.content` piece. The full answer takes the same time, but the first words come sooner.
- **`batch([input1, input2, ...])`** runs many separate inputs at the same time and returns the answers in the same order. This runs on your side, in parallel. It is not the same as a provider's special batch service. Set `config={"max_concurrency": 2}` to allow at most 2 calls at the same moment.
- **`batch_as_completed([...])`** is like `batch`, but it gives each answer as soon as it is ready, as a pair `(index, answer)`, so the order can be mixed.

### Each call is separate
This is the idea behind the story. `invoke` does not remember earlier calls. A model only knows what is inside the call you send now. To continue a conversation, you send the earlier messages again: the human's first message, the model's answer as an `AIMessage`, and the new question. The list grows with every turn. Managing that list is what "memory" means, and a later lesson shows how LangChain does it for you.

### Reading older code: prompt | model | parser
In older tutorials you will see this style:

    chain = prompt | model | parser

A `ChatPromptTemplate` (from `langchain_core.prompts`) is a message list with blanks in braces, such as `{topic}`. A parser such as `StrOutputParser` turns the `AIMessage` into plain text. The pipe `|` joins them into a **chain**, and a chain has the same methods as a model (`invoke`, `stream`, `batch`). This is called LCEL. It still works and you will meet it in other people's code, but this course builds agents with `create_agent` instead.

### Before the code
Teacher note: Ask this one question and wait: "You call model.invoke('My name is Ravi.') and then, as a separate call, model.invoke('What is my name?'). What happens?" Turn it into a multiple-choice question with these four options, in this order: A) It cannot know, because each call is separate and you must resend earlier messages. B) It answers Ravi, because LangChain stores the chat history automatically. C) It answers Ravi, but only when the temperature is set to 0. D) It raises an error, because the second call has no system message. (the right option is A; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(2) once). New: src/mylc/models.py (get_model), scripts/chat.py and scripts/chain_demo.py. Read the learner's own src/mylc/models.py from their project folder with your own file tools (never call get_code once per file) and walk through it: one function that makes the model, so the model name and parameters live in one place. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "In part 4, will 'Call 2 (alone)' know the name?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a model name is refused, read the error together: model names change, and the learner can pick another one from build.nvidia.com and set MODEL in .env. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The work is in two small files. `src/mylc/models.py` has one function, `get_model`, that makes the `ChatNVIDIA` model. Every later file calls it, so the model name and the parameters are in one place. `scripts/chat.py` then shows the four calls from step 1 in order: `invoke` (and the token counts), `stream`, `batch`, and the "no memory" test.

    python scripts/chat.py

Watch part 4 closely. The same question gets two different answers depending on what is inside the call. Then run the old style:

    python scripts/chain_demo.py

It does the same job with `prompt | model | parser`, so you can recognize it in other people's code.

New this lesson:
- `src/mylc/models.py` (get_model: makes the chat model)
- `scripts/chat.py` (invoke, stream, batch and the no-memory test)
- `scripts/chain_demo.py` (the older chain style, for reading)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, compare the temperature. Run `python scripts/chat.py --temp 0` three times and look at part 1. Then run `python scripts/chat.py --temp 1` three times. Which one gives the same words each time? Think about when you want each.

Second, run `python scripts/chat.py --max-tokens 5`. The answer is cut off. Look at the `finish_reason` line: what does it say, and why is it useful for a program to check it?

Third, use a model name that does not exist: set `MODEL=not-a-real-model` (in `.env`, or in your shell) and run `python scripts/chat.py`. Read the error together. It is the error you will see when a name is typed wrongly or a model is removed. Then put the real name back.

### Before you go on
You now know how one call works. A call can only use what is inside it, and one call can only answer in words. The next lesson, "Tools", lets the model ask for actions.

Teacher note: Before you call ship_and_next, ask this one question and wait: "You have 200 independent questions to send to the model. Which method would you use, invoke in a loop, stream, or batch, and why?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
