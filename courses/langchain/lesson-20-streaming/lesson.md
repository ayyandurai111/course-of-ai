# Lesson 20: Streaming

Goal: show the answer to the user while it is being written, and report progress while tools work.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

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

**Your guess:** What would you show the user while she waits? A) Nothing until the whole answer is ready B) The progress and the words as they arrive C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "Which stream_mode gives you the model's words one piece at a time, while they are written?" Options: A) values B) updates C) messages Right: C. Hint: one mode carries the model's words as they are written.

**Streaming** shows the work while it happens. You call `agent.stream(...)` instead of `agent.invoke(...)` and loop over what arrives.

    updates  -> what each step changed
    messages -> the model's words, piece by piece
    custom   -> what your own tool sends

Example: inside a tool, `get_stream_writer()("scanned notes.md")` sends a progress note. You receive it only if `"custom"` is in the `stream_mode` list.

### Build it: a careful tool and event streaming
A tool that reports progress should also work when you test it with `tool.invoke`, outside an agent:

    def progress(text):
        try:
            get_stream_writer()(text)
        except (RuntimeError, KeyError):
            pass   # not inside an agent run

Call `progress("scanned notes.md")` in your tool. Event streaming looks like this:

    stream = agent.stream_events(question, version="v3")
    for message in stream.messages:
        for piece in message.text:
            print(piece, end="", flush=True)
    final = stream.output

`final` is the same kind of result that `invoke` gives.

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
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.tools import tool
from langgraph.config import get_stream_writer

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
@tool
def scan() -> str:
    """Scan the files."""
    get_stream_writer()("scanned notes.md")
    return "2 files"

agent = create_agent(model, tools=[scan])
question = {"messages": [{"role": "user", "content": "Scan my files."}]}
for mode, chunk in agent.stream(question, stream_mode=["messages", "custom"]):
    if mode == "custom":
        print("progress:", chunk)
    elif chunk[0].type != "tool" and chunk[0].text:
        print("piece:", chunk[0].text.strip(), flush=True)
```

How to read it:

- `get_stream_writer` lets the tool report progress.
- `stream_mode` is a list, so two kinds of data arrive.
- Each item is a pair: the mode and the data.
- For `messages`, `chunk[0]` is one small piece of a message.
- `chunk[0].type` skips the tool's result, and `.strip()` removes spaces around a piece.

One example run (your wording may differ):

```text
progress: scanned notes.md
piece: Two
piece: files
piece: found.
```

## Wrap
Teacher note: Ask: "Why stream when the total time is the same?" One line from them. Then this teaser: "The next lesson tests the agent."
