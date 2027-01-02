# Lesson 12: Context Engineering

Goal: keep long conversations under control by clearing old tool results and summarizing old messages.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Meena chats with the file agent for an hour. Every file it read is pasted into the conversation, and every new call sends ALL of it again. Calls get slow and costly, and in the end they do not fit in the model's context window.

```python
history = []
for turn in range(1, 4):
    history += ["question", "a very long file " * 100]
    print("turn", turn, "sends", len(" ".join(history)), "characters")
```

It prints:

```text
turn 1 sends 1709 characters
turn 2 sends 3419 characters
turn 3 sends 5129 characters
```

**Your guess:** What would you remove or shrink first? A) The newest question B) The long file contents read many turns ago C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "What does ClearToolUsesEdit do when the context gets bigger than its trigger?" Options: A) It deletes the whole conversation and starts a new thread. B) It swaps older tool results for a placeholder and keeps the newest ones. C) It removes the tools from the agent so it cannot call them. Right: B. Hint: tool results are the biggest part and can be read again.

**Context engineering** means deciding what goes into each call. `ClearToolUsesEdit` swaps old tool results for a placeholder and keeps the newest. `SummarizationMiddleware` replaces old messages with a short summary.

    before:  old messages ............ + new messages
    after:   one short summary        + new messages

### Build it: clear old tool results
The summary cure is in the Code sample. The clearing cure is set up like this:

    from langchain.agents.middleware import (
        ContextEditingMiddleware, ClearToolUsesEdit)

    clear = ClearToolUsesEdit(trigger=2000, keep=1)
    agent = create_agent(model, tools=tools, middleware=[
        ContextEditingMiddleware(edits=[clear])])

It changes only what is **sent** to the model. The saved history still holds the full results, so do not look there to see the placeholder. If nothing is cleared, the chat has not passed `trigger` tokens yet.

### More detail (only if the learner asks)

Meena chats with the file agent for an hour. She asks it to read five files, and each file is pasted into the conversation as a tool result. On the next question, the agent sends ALL of it to the model again: the system prompt, every message, every long file. The calls get slower and more costly, and the model has more irrelevant text to be distracted by. In the end the conversation does not fit in the model's **context window**, the most text it can read at once.

**Context engineering** means deciding what goes into the model's context on each call. Two ready-made middleware from LangChain do the most common jobs.

### Cure 1: clear old tool results
Tool results are usually the biggest and the least reusable part: the agent read a file three turns ago and needs only what it learned. `ContextEditingMiddleware` applies a list of **edits**. The usual edit is `ClearToolUsesEdit`, and its parameters are:

| Parameter | What it does |
| --- | --- |
| `trigger` | The token count at which clearing starts. The default is 100000 |
| `keep` | How many of the newest tool results are never cleared. The default is 3 |
| `clear_at_least` | The least number of tokens to free when it runs. 0 means as much as needed |
| `clear_tool_inputs` | Also clear the arguments of the old tool calls. Off by default |
| `exclude_tools` | Tools whose results are never cleared |
| `placeholder` | The text that replaces a cleared result. The default is `[cleared]` |

`ContextEditingMiddleware(edits=[...], token_count_method="approximate")` counts tokens in an approximate way by default, or you can ask the model to count (`"model"`). A cleared result is not gone from your files: the agent can call the tool again if it needs it. So `exclude_tools` is for results the agent could NOT get again.

### Cure 2: summarize old messages
`SummarizationMiddleware` replaces the old part of the conversation with a short summary written by a model, and keeps the newest messages as they are. Its parameters:

| Parameter | What it does |
| --- | --- |
| `model` | The model that writes the summary. Required. A small, cheap one is fine |
| `trigger` | When to summarize (see below) |
| `keep` | How much recent context to keep untouched, for example `("messages", 20)`. This is the default |
| `summary_prompt` | Your own instructions for the summary. It must contain `{messages}` |
| `trim_tokens_to_summarize` | The most tokens given to the summary model. The default is 4000 |
| `token_counter` | Your own function for counting tokens |

The `trigger` and `keep` values are tuples with a kind and a number: `("tokens", 4000)`, `("messages", 20)` or `("fraction", 0.8)`. A **fraction** is part of the model's context size, and it needs the model's profile data, so use tokens or messages when you are not sure. A dictionary such as `{"tokens": 4000, "messages": 10}` means ALL conditions must be true (AND). A list of conditions means ANY of them (OR).

### Trade-offs
A summary is lossy. It keeps the gist, not the exact words or numbers, and it costs one extra model call. Facts that must never be lost belong in long-term memory (the Long-Term Memory lesson), not in a summary. Clear first and summarize second: the list order matters, because clearing is cheap and may already be enough.

### Also worth knowing
Inside an agent you pass the edit as `ContextEditingMiddleware(edits=[...])`; `keep` is 3 by default and the placeholder is `[cleared]`. `trigger` and `keep` of summarization are pairs such as `("tokens", 4000)` or `("messages", 20)`; a dictionary means all conditions, a list means any. A summary is lossy and costs a model call, so facts that must never be lost belong in long-term memory.

### From the course's full project
Experiments: lower the clearing trigger. How many tool results show as cleared after each turn? Keep only one message after summarizing. What does a very small `keep` cost?

## Code
Teacher note: Show the code. Ask: "The saved history is counted after each turn. When will it first get shorter?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.agents.middleware import SummarizationMiddleware
from langgraph.checkpoint.memory import InMemorySaver

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)

agent = create_agent(model, checkpointer=InMemorySaver(), middleware=[
    SummarizationMiddleware(model=model, trigger=("messages", 6), keep=("messages", 2))])

config = {"configurable": {"thread_id": "1"}}
for turn in range(1, 5):
    text = f"Say the number {turn}."
    result = agent.invoke({"messages": [{"role": "user", "content": text}]}, config)
    print("turn", turn, "history:", len(result["messages"]), "messages")
```

How to read it:

- `InMemorySaver` keeps the history between turns.
- `trigger=("messages", 6)` starts a summary once there are 6 messages or more.
- `keep=("messages", 2)` leaves the newest 2 messages as they are.
- The same model writes the answers and the summaries.

One example run (no model words are printed, only counts):

```text
turn 1 history: 2 messages
turn 2 history: 4 messages
turn 3 history: 6 messages
turn 4 history: 4 messages
```

## Wrap
Teacher note: Ask: "Why shorten old messages in a long conversation?" One line from them. Then this teaser: "The next lesson stops a risky action until a person says yes."
