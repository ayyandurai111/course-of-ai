# Lesson 20: Streaming

Goal: show the answer to the user while it is being written, and report progress while tools work.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A customer asks a question and for twenty seconds the screen shows nothing, because the agent is searching and writing. She thinks it is broken and closes the page. The agent was not slow. It just said nothing.

```python
def answer():
    words = ["Two", "files", "found."]     # all of them wait for the end
    return " ".join(words)

print(answer())
```

It prints:

```text
Two files found.
```

**Your guess:** What would you show the user while she waits?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Which stream_mode gives you the model's words one piece at a time, while they are written?" Options: A) values: the full state after every step B) messages: pairs of a text piece and its metadata C) updates: what each step changed D) custom: data your own tool sends Right: B. Hint: one mode carries the model's words as they are written.

Streaming shows work as it happens. `stream_mode="updates"` gives each step, `"messages"` gives the model's words piece by piece, and `"custom"` gives what your tool writes with `get_stream_writer()`.

### More detail (only if the learner asks)

A customer asks the shop's assistant a question, and for twenty seconds the screen shows nothing, because the agent is searching, reading and writing. The customer thinks it is broken and closes the page. The agent was not slow. It just said nothing. **Streaming** shows what is happening as it happens: the answer appears word by word, and progress appears while a tool works. The total time is the same, but the wait feels much shorter.

LangChain agents run on LangGraph, so they share its streaming. There are two layers.

### Layer 1: stream modes (the classic way)
`agent.stream(input, config, stream_mode=...)` gives you chunks while the agent runs. The `stream_mode` says what the chunks hold:

| `stream_mode` | Each chunk is |
| --- | --- |
| `"values"` | The whole state after every step |
| `"updates"` | Only what each step changed, as `{step name: update}` (you used this in the Your First Agent lesson) |
| `"messages"` | A pair `(piece of the model's text, metadata)`: the model's words as they are written |
| `"custom"` | Anything you send yourself from inside a tool |

You can pass a **list** of modes. Then every item is a pair `(mode, chunk)`, and you check the mode to know what you got.

### Progress from inside a tool
A slow tool can report its progress. Inside the tool you call `get_stream_writer()` (from `langgraph.config`), which gives you a function. Each message you pass to it appears in the `"custom"` stream, for example `writer("scanned notes.md")`. Outside a streaming run there is no writer, so a careful tool handles that case and stays quiet.

### Layer 2: event streaming (recommended for new apps)
In LangChain 1.3 and newer, `agent.stream_events(input, version="v3")` returns a **run object with typed projections**, instead of one stream you have to sort by mode. Each projection can be read on its own:

| Projection | What it gives you |
| --- | --- |
| `stream.messages` | One message stream for each model call |
| `message.text` | The text of that message, in small pieces (deltas) as they arrive |
| `message.tool_calls` | The tool calls of that message, as they are formed |
| `stream.values` | Snapshots of the agent's state |
| `stream.output` | The final state of the agent |
| `stream.subagents` | The runs of named subagents inside a supervisor |

Two helpers: `stream.interleave("messages", "tool_calls", "values")` lets you read several projections in one loop (it gives `(name, item)` pairs), and the async twin of the method is `astream_events`. Event streaming can also take your own transformers for custom projections. The documentation recommends event streaming for most apps and frontends, and says the older `stream_mode` way still works.

### Things to remember
- Print with `flush=True`, or the terminal waits for a full line.
- A model call that only asks for a tool has **no text**, so a stream of messages can contain empty ones.
- In a web app you send each piece to the browser as it arrives (for example with server-sent events or a websocket), and the browser appends it. The stream is the same.
- Streaming and guardrails need care together: a filter that runs after the model finishes cannot take back words that were already shown, so test your own setup.

### Also worth knowing
`"values"` gives the whole state after each step. LangChain 1.3 and newer also has event streaming, `agent.stream_events(input, version="v3")`, with typed projections such as `stream.messages`, recommended for new apps. A model call that only asks for a tool has no text. A filter that runs after the model cannot take back words already shown.

## Code
Teacher note: Show the code. Ask: "Which kind of line will be printed first?" Stop. Then they run it.

```python
import json
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.outputs import ChatGenerationChunk
from langchain.messages import AIMessage, AIMessageChunk
from langchain.agents import create_agent
from langchain.tools import tool
from langgraph.config import get_stream_writer

class StreamModel(GenericFakeChatModel):     # stand-in model that streams word by word
    def bind_tools(self, tools, **kwargs):
        return self

    def _stream(self, messages, *args, **kwargs):
        reply = next(self.messages)
        for c in reply.tool_calls:
            yield ChatGenerationChunk(message=AIMessageChunk("", tool_call_chunks=[
                {"name": c["name"], "args": json.dumps(c["args"]), "id": c["id"], "index": 0}]))
        for word in reply.text.split():
            yield ChatGenerationChunk(message=AIMessageChunk(word + " "))

@tool
def scan() -> str:
    """Scan the files."""
    get_stream_writer()("scanned notes.md")
    return "2 files"

model = StreamModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "scan", "args": {}, "id": "1"}]),
    AIMessage("Two files found.")]))
agent = create_agent(model, tools=[scan])
question = {"messages": [{"role": "user", "content": "Scan."}]}
for mode, chunk in agent.stream(question, stream_mode=["messages", "custom"]):
    if mode == "custom":
        print("progress:", chunk)
    elif chunk[0].type != "tool" and chunk[0].text:
        print("word:", chunk[0].text, flush=True)
```

Expected:

```text
progress: scanned notes.md
word: Two
word: files
word: found.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: look at the list of modes. Do not show the answer below until they have tried twice.

The tool reports its progress, but the user never sees it.

```python
import json
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.outputs import ChatGenerationChunk
from langchain.messages import AIMessage, AIMessageChunk
from langchain.agents import create_agent
from langchain.tools import tool
from langgraph.config import get_stream_writer

class StreamModel(GenericFakeChatModel):     # stand-in model that streams word by word
    def bind_tools(self, tools, **kwargs):
        return self

    def _stream(self, messages, *args, **kwargs):
        reply = next(self.messages)
        for c in reply.tool_calls:
            yield ChatGenerationChunk(message=AIMessageChunk("", tool_call_chunks=[
                {"name": c["name"], "args": json.dumps(c["args"]), "id": c["id"], "index": 0}]))
        for word in reply.text.split():
            yield ChatGenerationChunk(message=AIMessageChunk(word + " "))

@tool
def scan() -> str:
    """Scan the files."""
    get_stream_writer()("scanned notes.md")
    return "2 files"

model = StreamModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "scan", "args": {}, "id": "1"}]),
    AIMessage("Two files found.")]))
agent = create_agent(model, tools=[scan])
question = {"messages": [{"role": "user", "content": "Scan."}]}
for mode, chunk in agent.stream(question, stream_mode=["messages"]):
    if mode == "custom":
        print("progress:", chunk)
    elif chunk[0].type != "tool" and chunk[0].text:
        print("word:", chunk[0].text, flush=True)
```

It prints:

```text
word: Two
word: files
word: found.
```

Answer (for the teacher):

```python
for mode, chunk in agent.stream(question, stream_mode=["messages", "custom"]):
```

With the fix it prints:

```text
progress: scanned notes.md
word: Two
word: files
word: found.
```

## Wrap
Teacher note: Ask: "Why stream when the total time is the same?" One line from them. Then this teaser: "The next lesson tests the agent without a real model."
