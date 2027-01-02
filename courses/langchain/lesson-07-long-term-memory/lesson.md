# Lesson 7: Long-Term Memory

Goal: let your agent keep facts about a person across different conversations, using a store.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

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

**Your guess:** Where could the program keep this fact so that a new chat finds it? A) Inside Monday's chat only B) In a separate place filed under Meena's name C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "Why do we put the user id inside the namespace, for example ("memories", user_id)?" Options: A) Because the store only accepts namespaces made of two parts. B) So each user's memories stay separate from every other user's. C) Because it makes every search run faster for all users. Right: B. Hint: think about what goes wrong if everyone shares one folder.

Long-term memory lives in a **store**. Each saved item has a **namespace** (like folders), a **key** (like a file name) and a value. Tools reach the store through `runtime: ToolRuntime`, and the **context** tells them who is calling.

    ("memories", "meena") / "note"  ->  {"text": "likes short answers"}
    ("memories", "ben")             ->  nothing yet

### Build it: keep many facts
The Code sample saves under one fixed key, `"note"`, so a second note **replaces** the first. To keep every fact, give each one a new key:

    import uuid

    @tool
    def remember(text: str, runtime: ToolRuntime[Context]) -> str:
        """Save one fact about the user."""
        folder = ("memories", runtime.context.user_id)
        runtime.store.put(folder, str(uuid.uuid4()), {"text": text})
        return "saved"

`uuid.uuid4()` makes a random id, so two keys will not clash.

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
Teacher note: Show the code. Ask: "Meena saves a note. Whose folder will Ben's recall tool read?" Stop. Then they run it.

```python
import os
from dataclasses import dataclass
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.tools import tool, ToolRuntime
from langgraph.store.memory import InMemoryStore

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

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
agent = create_agent(model, tools=[remember, recall], store=InMemoryStore(), context_schema=Context)

def ask(user, text):
    result = agent.invoke({"messages": [{"role": "user", "content": text}]},
                          context=Context(user_id=user))
    return [m.text for m in result["messages"] if m.type == "tool"]

ask("meena", "Use remember to save this: I like short answers.")
print("meena:", ask("meena", "Use recall. What do you know about me?"))
print("ben:", ask("ben", "Use recall. What do you know about me?"))
```

How to read it:

- `runtime.store` is the store; `runtime.context.user_id` says who is calling, and the model cannot change it.
- `remember` puts a note in that user's folder; `recall` searches only that folder.
- `context=Context(user_id=user)` is set by your program on every call.
- `ask` returns the tool results, so you see what the tools really did.
- `m.type` says what kind of message it is: `"human"`, `"ai"`, `"system"` or `"tool"`.
- Each item that `search` returns keeps your dictionary in `.value`.

One example run (the saved wording may differ):

```text
meena: ['likes short answers']
ben: ['nothing saved']
```

## Wrap
Teacher note: Ask: "Why is the user id inside the namespace?" One line from them. Then this teaser: "The next lesson lets the agent answer from your own documents."
