# Lesson 6: Context Engineering

Goal: Control what the model sees on each call, so a long run stays fast, cheap and accurate.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A developer builds a code helper. In her tests it takes five steps, and it is great. In real use it takes forty steps. Around step thirty it starts asking for the same file again and again, and it seems to forget what the user asked at the start.

Teacher note (question): A very long run makes the agent forget the goal. What do you guess is the reason? A) Too much old text piles up B) The model got tired C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Old tool results are burying the important things; remove or shorten them.

## Concept

The context window is the amount of text a model can read in one call, measured in tokens. It holds the system prompt, tool descriptions, your goal, every step, and every tool result so far. Tool results usually grow fastest.

A bigger window does not fix this. The aim is the smallest set of useful information that makes the right action likely. One simple move: replace old tool results with a short note.

Here is something strange about agents: many of them get worse the longer they work. The part of your harness that decides what the model sees on each call is called context engineering. Tokens are small pieces of text, a bit shorter than a word on average. So the window holds much more than your question: the system prompt, the descriptions of all the tools, your goal, every step the model took, and every tool result so far. Tool results are usually the biggest part, and often useful for only a step or two. Once the model has used a file's content, replace it with a short note.

**How to cut safely.** To replace old tool results in the agent loop, change only their text. Keep each message and its `tool_call_id`, because the API expects a result for every request.

    def clear_old_results(messages, keep=2):
        results = [m for m in messages if m["role"] == "tool"]
        for m in results[:-keep]:
            m["content"] = "[old result removed]"

`results[:-keep]` means "all but the last `keep`". Use a `keep` of 1 or more.

To know how full the window is, read `reply.usage.prompt_tokens`, the number of tokens you just sent. `reply` is the whole answer from `create`, not only the message. Counting characters is a rough stand-in. A tool request may have no `content`, so write `m.get("content") or ""` when you count.

**Compacting**, which means replacing a long history with a summary, takes two steps:

    ask_summary = {"role": "user", "content":
        "Summarize the work so far. Keep the goal, decisions, "
        "open problems and file names."}
    summary = ask(messages + [ask_summary]).content
    messages = [messages[0], {"role": "user", "content":
                "Goal and work so far:\n" + summary}]

Here `messages[0]` is your system prompt. Do this after every tool request has its result. If the summary misses something, it is gone, so keep the full history in a file if you may need it.

### Go deeper (only if the learner asks)
A bigger window does not fix this. Engineers have reported that models can do worse as the input gets longer, even on simple tasks. Anthropic's post "Effective context engineering for AI agents" (September 2025) describes context as a limited resource with smaller and smaller returns. The aim is not to include everything. It is to find the smallest set of useful information that makes the right action likely.

You do not need all six in every agent. Start with the simplest one that fixes your problem.

1. **A clear, short system prompt.** These are the standing instructions at the start of every call. Do not fill them with one rule for every past failure, and do not keep them so vague they say nothing. Say what the agent is for, how to behave, and what to do when unsure. Add a line only when a real failure shows you need it. ("Prompt Engineering" goes deeper.)
2. **Load information just in time.** Do not paste whole documents at the start. Keep short references such as file paths, and let the agent fetch what it needs with a tool.
3. **Clear old tool results.** Once the model has used a result, replace its text with a short note.
4. **Compact the history.** When the context is nearly full, ask the model to write a short summary of the work so far, and start a new context from that summary. A summary always loses detail, so keep decisions, open problems and file names, and drop raw outputs.
5. **Keep notes outside the context.** Let the agent write progress notes to a file and read them later. That leads straight into "Memory and State".
6. **Use helper agents with clean windows.** A helper does a big, messy job in its own context and returns only a short result. That is the lesson on multi-agent systems.

Teacher note (question): Your agent is at step 30 with ten big file contents from earlier steps. What do you cut first? A) The user's goal B) The system prompt C) The old tool results D) The newest result
Teacher note (hint): Which text is big and probably already used? Then ask instead: "Do you still need a file you read 25 steps ago, in full?"
Teacher note (answer): C. Cut old tool results; keep the goal, the system prompt and the newest results.

## Code

Four long reports go to a real model, once in full and once after old reports are removed. The refund is in the newest one.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

messages = [{"role": "system", "content": "Answer in one short line."},
            {"role": "user", "content": "Which report mentions a refund?"}]
for n in range(1, 5):
    text = "refund for order 7" if n == 4 else "nothing special"
    messages.append({"role": "user", "content": f"report {n}: {text}. " + "filler " * 300})

def size(ms):
    return sum(len(m["content"]) for m in ms)

def clear_old(ms, keep=2):
    for m in [m for m in ms if m["content"].startswith("report")][:-keep]:
        m["content"] = "[old report removed]"

for label in ["before", "after"]:
    print(label, size(messages), "chars ->", ask(messages).content)
    clear_old(messages)
```

How to read it:

- The loop adds four long reports to `messages`; only the last one mentions a refund.
- `size` counts the characters in all messages.
- `clear_old` replaces the text of all but the newest two reports.
- The question is asked before and after clearing.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
before 8567 chars -> Report 4.
after 4353 chars -> Report 4.
```

Teacher note (question): Will the second size be about the same, about half, or almost nothing? Can the model still answer?
Teacher note (hint): `clear_old` keeps two reports.
Teacher note (answer): About half, and yes: the refund is in a kept report.

## Wrap

You can now control what the model sees during a run. One part is still left: the words you write yourself. Next, "Prompt Engineering for Agents".

### Go deeper (only if the learner asks)
Because your loop sends the same beginning at every step, some providers can reuse their earlier work on it. This is called prompt caching. If the start of the request is exactly the same as a recent one, the call can be cheaper and faster.

Not every provider does this, and the ones that do work in different ways, so read the guide of the provider you use. Two rules follow, and they are good habits with any provider. Keep the start stable and add new things at the end. And be careful with anything that changes early, such as a timestamp in the system prompt, because one early change can make everything after it miss the cache.

There are limits. The cache expires after a short time, and prices change, so check the current documentation. There is also a real tension: caching likes a past that never changes, while trimming changes the past on purpose. If you trim, do it in larger steps and less often.

Teacher note (question): In one line: why can a longer context make an agent worse?
Teacher note (hint): Where does the important information end up?
Teacher note (answer): The important facts get buried under old results, and each call costs more.
