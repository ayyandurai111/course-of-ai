# Lesson 2: Models and Messages

Goal: talk to a model through LangChain, and learn exactly what goes in (messages and parameters) and what comes back.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A learner types her name. The model greets her. Then she asks for her name and it does not know. This is what her program did, shown in plain Python with no model.

```python
history = ["My name is Ravi."]        # typed a moment ago
question = "What is my name?"

sent = [question]                     # what her program sends now
print("The model receives:", sent)
print("Is the name in it?", "Ravi" in str(sent))
```

It prints:

```text
The model receives: ['What is my name?']
Is the name in it? False
```

**Your guess:** How could the model answer with her name? A) Ask the same question again in clearer words B) Send the earlier line together with the question C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "What must the second call contain so that the model can answer with the name?" Options: A) Only the new question, sent a second time; B) The earlier messages and the new question; C) A larger max_tokens value for the reply. Right: B. Hint: point back at the plain Python.

A call knows only what you send in it. LangChain gives you a chat model, and you send it a list of messages. To continue a talk, send the earlier messages again.

    call 1:  [my name is Ravi]                       -> "Hello Ravi"
    call 2:  [my name is Ravi, Hello Ravi, my name?] -> can answer

### More detail (only if the learner asks)

Here is a bug that is not a bug. A learner types "My name is Ravi." and the model answers kindly. Then she types "What is my name?" and the model says it does not know. She is sure it is a bug. It is not. Her program made two separate calls, and a call has no memory of any other call.

This lesson is about the call itself: how to get a model, what you send, what you get back, and which method to use.

### Getting a model
LangChain gives you two ways to get a chat model.

**The provider class.** Every provider package has a class whose name starts with `Chat`. NVIDIA's API speaks the OpenAI format, so here it is `ChatOpenAI`, from the package `langchain_openai`, with NVIDIA's `base_url`. You write the model name and the parameters yourself:

    ChatOpenAI(base_url="https://integrate.api.nvidia.com/v1", api_key=os.environ["NVIDIA_API_KEY"],
               model="model-name", temperature=0.2, max_tokens=512)

**The universal function.** `init_chat_model` (from `langchain.chat_models`) makes a model for any provider whose package is installed. You give it the model name, and the provider either inside the name (`"provider:model-name"`) or in the argument `model_provider`:

    init_chat_model("model-name", model_provider="provider", temperature=0.2)

Both return the same kind of object, so the rest of your program does not care which one made it. This course uses `ChatOpenAI` directly, pointed at NVIDIA. Use `init_chat_model` when you want to switch providers by changing a string.

### Parameters
These are the standard parameters of a chat model:

| Parameter | What it does |
| --- | --- |
| `model` | The model's name. Required. |
| `temperature` | How random the answers are. Lower is steadier, higher is more varied. |
| `max_tokens` | The longest answer the model may write. A **token** is a small piece of text, about a short word or part of a word. |
| `timeout` | How many seconds to wait for an answer before giving up. |
| `max_retries` | How many times to try again after a failed request. The documentation gives 6 as the default, with waiting time that grows between tries. |

Not every provider supports every parameter, so check the reference page of the class you use. We pass `model`, `temperature` and `max_tokens` to `ChatOpenAI`.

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
- `.response_metadata` holds extra facts from the provider, such as `finish_reason` (`"length"` means `max_tokens` cut the answer off).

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

## Code
Teacher note: Show the code. Ask: "Which of the two printed lines will know the name?" Stop. Then they run it.

### Setup (once)

1. Get a free key at https://build.nvidia.com.
2. Run `pip install langchain langchain-openai`.
3. Set the key in your own terminal. Windows PowerShell: `$env:NVIDIA_API_KEY="your-key"`. Mac or Linux: `export NVIDIA_API_KEY="your-key"`. Never paste the key in chat or in code.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.messages import HumanMessage

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0, max_tokens=200)

first = HumanMessage("My name is Ravi.")
reply = model.invoke([first])

print("alone:", model.invoke("What is my name?").content)
print("with history:", model.invoke([first, reply, HumanMessage("What is my name?")]).content)
```

How to read it:

- `ChatOpenAI` with `base_url` connects to NVIDIA and sets the parameters once.
- `reply` is an `AIMessage`, the answer to the first call.
- The third call sends one string, so it holds one message only.
- The last call sends a list of three messages: the first one, the answer and the new question.
- `os.environ["NVIDIA_API_KEY"]` reads the key you set in your terminal. A `KeyError` here means it is not set in this terminal.
- `os.environ.get("NVIDIA_MODEL", "...")` reads a setting, and uses the second value if you did not set one.
- `extra_body` adds fields to the request that `ChatOpenAI` has no parameter for. This one is for NVIDIA's model: `enable_thinking: False` asks it to answer without writing its reasoning first. Other providers may reject it.

One example run (your wording may differ):

```text
alone: I don't know your name.
with history: Your name is Ravi.
```

## Wrap
Teacher note: Ask: "Why did the model know the name only in the second line?" One line from them. Then this teaser: "The next lesson lets the model ask your program to do things."
