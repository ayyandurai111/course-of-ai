# Lesson 2: Models and Messages

Goal: talk to a model through LangChain, and learn exactly what goes in (messages and parameters) and what comes back.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A learner types her name. The model greets her. Then she asks for her name and it does not know. Here is the same thing in plain Python, with a small function standing in for the model.

```python
def fake_model(messages):
    for text in messages:
        if text.startswith("My name is "):
            return "Your name is " + text[11:].rstrip(".")
    return "I don't know your name."

print(fake_model(["My name is Ravi."]))
print(fake_model(["What is my name?"]))
```

It prints:

```text
Your name is Ravi
I don't know your name.
```

**Your guess:** Why did the second call fail, and what would you change?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "What must the second call contain so that the model can answer with the name?" Options: A) Only the new question, sent a second time; B) A higher temperature so it thinks harder; C) The earlier messages and the new question; D) A larger max_tokens value for the reply. Right: C. Hint: point back at the plain Python.

A call knows only what you send in it. LangChain gives you a chat model, and you send it a list of messages. To continue a talk, send the earlier messages again.

### More detail (only if the learner asks)

Here is a bug that is not a bug. A learner types "My name is Ravi." and the model answers kindly. Then she types "What is my name?" and the model says it does not know. She is sure it is a bug. It is not. Her program made two separate calls, and a call has no memory of any other call.

This lesson is about the call itself: how to get a model, what you send, what you get back, and which method to use.

### Getting a model
LangChain gives you two ways to get a chat model.

**The provider class.** Every provider package has a class whose name starts with `Chat`. For NVIDIA it is `ChatNVIDIA`, from the package `langchain_nvidia_ai_endpoints`. You write the model name and the parameters yourself:

    ChatNVIDIA(model="model-name", temperature=0.2, max_tokens=512)

**The universal function.** `init_chat_model` (from `langchain.chat_models`) makes a model for any provider whose package is installed. You give it the model name, and the provider either inside the name (`"provider:model-name"`) or in the argument `model_provider`:

    init_chat_model("model-name", model_provider="provider", temperature=0.2)

Both return the same kind of object, so the rest of your program does not care which one made it. The course's project code uses `ChatNVIDIA` directly, because NVIDIA is its provider; the samples here use a fake model so they run without a key. Use `init_chat_model` when you want to switch providers by changing a string.

### Parameters
These are the standard parameters of a chat model:

| Parameter | What it does |
| --- | --- |
| `model` | The model's name. Required. |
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

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.outputs import ChatGeneration, ChatResult
from langchain.messages import AIMessage
from langchain.messages import HumanMessage

class NameModel(GenericFakeChatModel):     # stand-in model: it only knows what you send
    def _generate(self, messages, *args, **kwargs):
        names = [m.text[11:].strip(".") for m in messages if m.text.startswith("My name is ")]
        text = f"Your name is {names[0]}." if names else "I don't know your name."
        return ChatResult(generations=[ChatGeneration(message=AIMessage(text))])

model = NameModel(messages=iter([]))

first = HumanMessage("My name is Ravi.")
reply = model.invoke([first])

print("alone:", model.invoke("What is my name?").content)
print("with history:", model.invoke([first, reply, HumanMessage("What is my name?")]).content)
```

Expected:

```text
alone: I don't know your name.
with history: Your name is Ravi.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: name the object to look at, not the code. Do not show the answer below until they have tried twice.

This model hit its token limit. The answer stops in the middle, and the program does not notice.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage

# a scripted reply, marked the way a provider marks an answer cut off by max_tokens
model = GenericFakeChatModel(messages=iter([
    AIMessage("A token is a small", response_metadata={"finish_reason": "length"})]))

reply = model.invoke("Explain what a token is.")
print(reply.content)
```

It prints:

```text
A token is a small
```

Answer (for the teacher):

```python
if reply.response_metadata.get("finish_reason") == "length":
    print("Cut off: raise max_tokens")
```

With the fix it prints:

```text
A token is a small
Cut off: raise max_tokens
```

## Wrap
Teacher note: Ask: "Why did the model know the name only in the second line?" One line from them. Then this teaser: "The next lesson lets the model ask your program to do things."
