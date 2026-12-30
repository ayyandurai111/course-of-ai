# Lesson 5: Structured Output

Goal: make the model and the agent return typed data (a Pydantic object) that your program can use, not only text.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

An agent answers: "I think it is probably inventory.py, which has around 40 lines, but I am not completely sure." A person understands this. A program does not. The developer cuts the file name out of the sentence with a pattern, and the next day the model words it differently.

```python
answer = "I think it is probably inventory.py, around 40 lines."
words = answer.split()
print(words[5])

answer = "Probably the longest one is inventory.py."
print(answer.split()[5])
```

It prints:

```text
inventory.py,
inventory.py.
```

**Your guess:** How would you make the answer easy for a program to read?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "After you call agent.invoke(...) with a response_format, where do you find the structured object?" Options: A) In result["structured_response"], next to the normal messages. B) In result["messages"][-1].content, written as plain text. C) In result["output"], which every agent always has. D) In a file called structured.json in the project folder. Right: A. Hint: the agent still keeps its messages; the object is stored next to them.

You describe the shape you want with a Pydantic class, a class with typed fields. LangChain makes the model fill that shape, on a model with `with_structured_output` or on an agent with `response_format`.

### More detail (only if the learner asks)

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

### Also worth knowing
A program should also check the facts it can check, for example that every file the answer names really exists. Pydantic only checks the shape.

## Code
Teacher note: Show the code. Ask: "What will the two printed lines show?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from typing import Literal
from pydantic import BaseModel
from langchain.agents import create_agent
from langchain.agents.structured_output import ToolStrategy

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

class Answer(BaseModel):
    file: str
    confidence: Literal["high", "medium", "low"]

model = FakeModel(messages=iter([AIMessage("", tool_calls=[
    {"name": "Answer", "args": {"file": "inventory.py", "confidence": "medium"}, "id": "1"}])]))
agent = create_agent(model, tools=[], response_format=ToolStrategy(Answer))
result = agent.invoke({"messages": [{"role": "user", "content": "Longest file?"}]})

answer = result["structured_response"]
print(type(answer).__name__)
print(answer.file, answer.confidence)
```

Expected:

```text
Answer
inventory.py medium
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: look at the class, not at the agent. Do not show the answer below until they have tried twice.

A contact has a name and sometimes an email. Here the email is required, and the text has none. The model is told about the error, tries again and makes one up.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from pydantic import BaseModel
from langchain.agents import create_agent
from langchain.agents.structured_output import ToolStrategy

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

class Contact(BaseModel):
    name: str
    email: str

def call(args, id):
    return AIMessage("", tool_calls=[{"name": "Contact", "args": args, "id": id}])

model = FakeModel(messages=iter([
    call({"name": "Asha Rao"}, "1"),                                     # honest
    call({"name": "Asha Rao", "email": "asha@example.com"}, "2"),        # invented on retry
]))
agent = create_agent(model, tools=[], response_format=ToolStrategy(Contact))
result = agent.invoke({"messages": [{"role": "user", "content": "The designer is Asha Rao."}]})
print(result["structured_response"])
```

It prints:

```text
name='Asha Rao' email='asha@example.com'
```

Answer (for the teacher):

```python
email: str | None = None
```

With the fix it prints:

```text
name='Asha Rao' email=None
```

## Wrap
Teacher note: Ask: "Why should a fact that is sometimes missing be optional?" One line from them. Then this teaser: "The next lesson makes the agent remember a conversation."
