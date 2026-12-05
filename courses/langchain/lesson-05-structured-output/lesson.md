# Lesson 5: Structured Output

Goal: make the model and the agent return typed data (a Pydantic object) that your program can use, not only text.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Short-Term Memory". Its goal, in the lesson's own words, is: "make your agent remember a conversation, using a checkpointer and a thread id." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Data, not sentences
Teacher note: Tell the story first. Then teach the Pydantic idea, the two places to use it and the strategy names one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands where the structured result is found, because the question is about it. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Look at a typical answer from the agent of the Your First Agent lesson: "I think it is probably inventory.py, which has around 40 lines, but I am not completely sure." A person understands this. A program does not. To use the file name, the developer writes a pattern to cut it out of the sentence. The next day the model words the answer differently and the pattern breaks. She does not want sentences. She wants a file name, a number and a confidence level, in a form a program can read every time.

### Describing the shape: Pydantic
You describe the shape you want with a **Pydantic** class. Pydantic is a Python library that checks data. You write a class with typed fields:

    class Answer(BaseModel):
        answer: str = Field(description="The answer in one or two sentences.")
        confidence: Literal["high", "medium", "low"] = Field(description="...")

- `BaseModel` and `Field` come from `pydantic`.
- The **type** (`str`, `int`, `list[str]`) says what kind of value the field holds.
- `Literal["high", "medium", "low"]` allows only those exact words.
- `Field(description="...")` is read by the model, just like a tool's docstring. It is the instruction for that field. Write it well.
- A field that may be missing is written `str | None = None`. Use this for facts that are sometimes not there. If you make every field required, a model may invent a value to fill it.
- The class docstring describes the whole object.

Pydantic checks the data: a wrong word in a `Literal`, or a missing required field, raises a `ValidationError`.

### Place 1: on a model
`model.with_structured_output(Answer)` returns a model that gives back an `Answer` object instead of an `AIMessage`. Use it when you only need to turn text into data, for example to pull a name and an email out of a paragraph. No tools and no loop are needed:

    result = model.with_structured_output(ContactInfo).invoke("...text...")
    result.name

### Place 2: on an agent
For an agent, use the parameter `response_format` of `create_agent`. The agent does its normal work, using tools as needed, and at the end it produces your object. You find it in the result under the key `"structured_response"`:

    result = agent.invoke({"messages": [...]})
    result["structured_response"]

The normal messages are still in `result["messages"]`.

### Strategies: how the model is made to obey
`response_format` takes a strategy, from `langchain.agents.structured_output`:

- **`ToolStrategy(Schema)`** gets the structure through a tool call: the schema becomes a special tool, and the model "calls" it with the final data. It works with any model that can call tools.
- **`ProviderStrategy(Schema)`** uses the provider's own native structured-output feature, for providers that have one (the documentation names OpenAI, Anthropic and xAI as examples).

If you pass a bare schema, LangChain chooses for you, and uses the tool way when the provider has no native feature. We write `ToolStrategy(Answer)` out loud, so nothing is hidden. Two useful options of `ToolStrategy`: `tool_message_content` sets the text of the message shown in the history, and `handle_errors` (on by default) sends a validation mistake back to the model so it can try again. With `handle_errors=False` the error goes straight to you.

One rule: if the agent has tools, the model must be able to use tools and structured output together.

### When it goes wrong
A model can fail to produce the object. Then `result["structured_response"]` may be missing. Always check for that (`result.get("structured_response")`) and decide what your program does. Do not trust the content blindly either: a model can write a file name that does not exist, and Pydantic only checks the shape, not the truth. Your program should check facts it can check.

### Before the code
Teacher note: Ask this one question and wait: "After you call agent.invoke(...) with a response_format, where do you find the structured object?" Turn it into a multiple-choice question with these four options, in this order: A) In result["structured_response"], next to the normal messages. B) In result["messages"][-1].content, written as plain text. C) In result["output"], which every agent always has. D) In a file called structured.json in the project folder. (the right option is A; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(5) once). New: src/mylc/schemas.py, scripts/extract.py, scripts/ask_structured.py and tests/test_schemas.py; src/mylc/agent.py changes (build_agent gets a `structured` option). Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: schemas.py holds the shapes, agent.py only adds one parameter. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "What will `type(result).__name__` print in extract.py?" Then give the commands and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a model refuses structured output with tools, read the error together and explain that the model must support tool calling and structured output at the same time; the learner can set another MODEL in .env. Then, with the learner, write ONE schema for THEIR own agent's answer (from set_dream_agent) in schemas.py, with clear Field descriptions, and add a test for it in tests/test_schemas.py. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The work has three parts. `src/mylc/schemas.py` holds two shapes: `Answer` (an answer with the files it used and a confidence level) and `ContactInfo` (a name, with an optional email and phone). `scripts/extract.py` uses `with_structured_output` on a plain model to pull contact details out of text. `scripts/ask_structured.py` uses the agent from the Your First Agent lesson with `response_format=ToolStrategy(Answer)`, and then checks the result like a program would: does every file the agent names really exist?

First the fast tests, which need no model and no key:

    pytest

Then the two scripts:

    python scripts/extract.py
    python scripts/ask_structured.py "Where is the function total_value defined, and what does it return?"

New this lesson:
- `src/mylc/schemas.py` (the shapes: Answer and ContactInfo)
- `src/mylc/agent.py` (changed: `build_agent(structured=True)` adds the response format)
- `scripts/extract.py` and `scripts/ask_structured.py` (commands you run)
- `tests/test_schemas.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, ask something the files cannot answer: `python scripts/ask_structured.py "What is the phone number of the shop owner?"`. Look at `confidence` and `files_used`. Does the agent admit that it does not know?

Second, give `extract.py` a text with no email: `python scripts/extract.py "The designer is Asha Rao."`. Look at `email`. Now change `email: str | None = None` to `email: str` in `schemas.py` and run it again. What does the model put there, or what error comes? Put it back, and think about why optional fields are safer.

Third, delete the `Field(description=...)` text of `confidence` and run `ask_structured.py` three times. Do the answers stay as steady as before?

### Before you go on
Your agent now returns data a program can use and check. Everything so far happens inside one run: when the program ends, the agent forgets. The next lesson, "Short-Term Memory", fixes that.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What fields would the answer of your own agent need, so that a program could use it without reading any sentences?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
