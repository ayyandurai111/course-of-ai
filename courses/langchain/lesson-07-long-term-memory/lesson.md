# Lesson 7: Long-Term Memory

Goal: let your agent keep facts about a person across different conversations, using a store.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

On Monday Meena says she likes very short answers. On Tuesday she opens a new chat and gets long answers again. Short-term memory belongs to one thread. She wants memory that belongs to HER.

```python
threads = {"monday": ["I like short answers."], "tuesday": []}

print("Tuesday knows:", threads["tuesday"])
```

It prints:

```text
Tuesday knows: []
```

**Your guess:** Where would you keep a fact so that every new chat can find it?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Why do we put the user id inside the namespace, for example ("memories", user_id)?" Options: A) Because the store only accepts namespaces made of two parts. B) So each user's memories stay separate from every other user's. C) Because it makes every search run faster for all users. D) Because a key must always be a number, not a name. Right: B. Hint: think about what goes wrong if everyone shares one folder.

Long-term memory lives in a store. Each document has a namespace (like folders), a key and a value. Tools reach the store through `runtime: ToolRuntime`, and the context tells them who is calling.

### More detail (only if the learner asks)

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

### Also worth knowing
The store methods are `put`, `get`, `search` (10 items by default) and `delete`. Context is not saved in the conversation. Whatever the agent writes it may read back and trust later, so save only short, useful facts, never secrets, and let the user see and delete them.

### From the course's full project
In the project demo, look at what is really in the store. The agent chose the words. Ask it to remember something that looks like a password: will it be saved? Nothing in the code stops it yet; guardrails come later.

## Code
Teacher note: Show the code. Ask: "Meena saves a note. What will Ben's recall print?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from dataclasses import dataclass
from langchain.agents import create_agent
from langchain.tools import tool, ToolRuntime
from langgraph.store.memory import InMemoryStore

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

@dataclass
class Context:
    user_id: str

@tool
def remember(text: str, runtime: ToolRuntime[Context]) -> str:
    """Save one fact about the user."""
    runtime.store.put(("memories", runtime.context.user_id), "note", {"text": text})
    return "saved"

@tool
def recall(runtime: ToolRuntime[Context]) -> str:
    """Read the saved facts about the user."""
    items = runtime.store.search(("memories", runtime.context.user_id))
    return "; ".join(i.value["text"] for i in items) or "nothing saved"

store = InMemoryStore()

def run(user, tool_name, args):
    model = FakeModel(messages=iter([
        AIMessage("", tool_calls=[{"name": tool_name, "args": args, "id": "1"}]),
        AIMessage("Done.")]))
    agent = create_agent(model, tools=[remember, recall], store=store, context_schema=Context)
    result = agent.invoke({"messages": [{"role": "user", "content": "go"}]},
                          context=Context(user_id=user))
    return result["messages"][-2].text      # the tool's result

run("meena", "remember", {"text": "likes short answers"})
print("meena:", run("meena", "recall", {}))
print("ben:", run("ben", "recall", {}))
```

Expected:

```text
meena: likes short answers
ben: nothing saved
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: look at the first argument of put and search. Do not show the answer below until they have tried twice.

A shortcut: one namespace for everyone. Now Ben can read what Meena saved.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from dataclasses import dataclass
from langchain.agents import create_agent
from langchain.tools import tool, ToolRuntime
from langgraph.store.memory import InMemoryStore

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

@dataclass
class Context:
    user_id: str

def namespace(runtime):
    return ("memories",)

@tool
def remember(text: str, runtime: ToolRuntime[Context]) -> str:
    """Save one fact about the user."""
    runtime.store.put(namespace(runtime), "note", {"text": text})
    return "saved"

@tool
def recall(runtime: ToolRuntime[Context]) -> str:
    """Read the saved facts about the user."""
    items = runtime.store.search(namespace(runtime))
    return "; ".join(i.value["text"] for i in items) or "nothing saved"

store = InMemoryStore()

def run(user, tool_name, args):
    model = FakeModel(messages=iter([
        AIMessage("", tool_calls=[{"name": tool_name, "args": args, "id": "1"}]),
        AIMessage("Done.")]))
    agent = create_agent(model, tools=[remember, recall], store=store, context_schema=Context)
    result = agent.invoke({"messages": [{"role": "user", "content": "go"}]},
                          context=Context(user_id=user))
    return result["messages"][-2].text      # the tool's result

run("meena", "remember", {"text": "likes short answers"})
print("meena:", run("meena", "recall", {}))
print("ben:", run("ben", "recall", {}))
```

It prints:

```text
meena: likes short answers
ben: likes short answers
```

Answer (for the teacher):

```python
return ("memories", runtime.context.user_id)
```

With the fix it prints:

```text
meena: likes short answers
ben: nothing saved
```

## Wrap
Teacher note: Ask: "Why is the user id inside the namespace?" One line from them. Then this teaser: "The next lesson lets the agent answer from your own documents."
