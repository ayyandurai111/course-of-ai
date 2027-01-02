# Lesson 16: Streaming: Show Progress While It Works

Goal: Show the agent's answer while it is written, and put split-up tool calls back together.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A person asks an agent a question and the screen stays empty. After 10 seconds they wonder if it crashed. After 25 seconds they press refresh, and the work is lost. The agent was fine. It was only quiet.

Teacher note (question): The screen stays empty for a long time. What would make you wait calmly? A) See the answer appear bit by bit B) A bigger screen C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Show the answer piece by piece as it arrives.

## Concept

With **streaming**, the model sends its answer in small pieces while it writes, and your program prints each piece at once. The full answer takes the same time, but the first words come early. Streaming changes how waiting feels. It does not change how long the work takes.

The full answer takes the same time. But the first word comes after a second, not after twenty-five.

**Reading the pieces.** To fill that empty screen, ask with `stream=True`. You then get a stream to loop over, in place of one reply.

    text = ""
    calls = {}
    stream = client.chat.completions.create(
        model=MODEL, messages=messages, stream=True)
    for chunk in stream:
        if not chunk.choices:
            continue
        piece = chunk.choices[0].delta.content or ""
        print(piece, end="", flush=True)
        text += piece

`end=""` stops `print` from adding a new line. `flush=True` shows the piece at once.

Tool pieces are in `delta.tool_calls`. Group them by `index`. The `id` and name come first, then the arguments in fragments:

    for part in chunk.choices[0].delta.tool_calls or []:
        c = calls.setdefault(part.index, {"id": "", "type": "function",
              "function": {"name": "", "arguments": ""}})
        c["id"] += part.id or ""
        c["function"]["name"] += part.function.name or ""
        c["function"]["arguments"] += part.function.arguments or ""

These lines go at the end of the `for chunk` loop. After the loop, add `{"role": "assistant", "content": text or None, "tool_calls": list(calls.values())}` to `messages`, if there were calls. Then run each one and add its `tool` message, as in "The Agent Loop".

### Go deeper (only if the learner asks)
Stream when a person is watching. Do not stream helper agents, background workers or evaluation runs, because nobody reads that output and it only makes the logs messy.

**What arrives.** Each chunk holds a small `delta`: a piece of text, or a piece of a tool call. Some chunks are empty, so check before reading.

**Never run a tool call early.** Half of the arguments is not valid JSON. Collect all pieces, then parse and check them.

**Several tool calls** can arrive mixed. Keep them apart by the `index` of each piece. The sample assumes a single call.

**When the stream breaks.** The connection can drop in the middle. Mark the answer as incomplete, and do not save it as finished.

**Cancel.** Let the person stop a long answer. It saves time and can save cost.

Teacher note (question): What does streaming change? A) The total time gets much shorter B) The model becomes smarter C) Tool calls are no longer needed D) The person sees progress sooner
Teacher note (hint): The work is the same. Then ask instead: "Does printing word by word make the model write faster?"
Teacher note (answer): D. Progress is visible sooner.

## Code

Real streaming from the NVIDIA API: first text, then a tool call that arrives in pieces.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import json, os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def tool(name, description, *inputs):
    return {"type": "function", "function": {
        "name": name, "description": description,
        "parameters": {"type": "object", "required": list(inputs),
                       "properties": {i: {"type": "string"} for i in inputs}}}}

tools = [tool("list_files", "List files in a folder.", "path")]

def stream(prompt, **extra):
    return client.chat.completions.create(
        model=MODEL, messages=[{"role": "user", "content": prompt}],
        stream=True, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)

for chunk in stream("Say what a harness is, in two sentences."):
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)

name, args = "", ""
for chunk in stream("List the files in the folder '.' with the tool.", tools=tools):
    for part in (chunk.choices and chunk.choices[0].delta.tool_calls) or []:
        name += part.function.name or ""
        args += part.function.arguments or ""        # collect, do not run yet
print("\nrun", name, json.loads(args or "{}"))
```

How to read it:

- `stream=True` makes the reply arrive in small chunks.
- The first loop prints each piece of text as soon as it arrives.
- The second loop joins the pieces of the tool name and arguments.
- `json.loads` reads the arguments only after the last piece.

For a broken or cancelled stream, wrap the loop:

    finished = False
    try:
        with stream:
            for chunk in stream:
                show(chunk)
        finished = True
    except KeyboardInterrupt:
        print("\ncancelled")
    except Exception as e:
        print("\nanswer incomplete:", type(e).__name__)

`show` stands for your printing code. `with stream` closes the connection when you leave, also after Ctrl+C. Save the answer as finished only when `finished` is `True`.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
A harness is the code around a model. It lets the model act safely.
run list_files {'path': '.'}
```

Teacher note (question): Why is `json.loads` outside the second loop?
Teacher note (hint): What does `args` hold halfway through?
Teacher note (answer): Only after the loop are all the pieces there.

## Wrap

Stream when a person is watching; keep it off for jobs that run alone. Next, "Production, Deployment, and the Future": running the agent for other people, without you watching.

### Go deeper (only if the learner asks)
A normal call returns one finished answer. A streamed call returns many small chunks. Most chunks carry a few words. But tool calls also arrive in pieces: first the id and the tool name, then the arguments a few characters at a time (`{"pa`, then `th": "."}`).

**Streaming changes how waiting feels. It does not change how long the work takes.**

Teacher note (question): In one line: why must the code collect all pieces before running a tool?
Teacher note (hint): What is one fragment on its own?
Teacher note (answer): A fragment is not valid JSON; the call is only complete when every piece has arrived.
