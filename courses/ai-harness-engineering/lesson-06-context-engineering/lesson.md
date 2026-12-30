# Lesson 6: Context Engineering

Goal: Control what the model sees on each call, so a long run stays fast, cheap and accurate.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A developer builds a code helper. In her tests it takes five steps, and it is great. In real use it takes forty steps. Around step thirty it starts asking for the same file again and again, and it seems to forget what the user asked at the start.

Teacher note (question): Why do you think it got worse, and what would you do?
Teacher note (hint): The loop sends the whole conversation again at every step. What is piling up?
Teacher note (answer): Old tool results are burying the important things; remove or shorten them.

## Concept

The context window is the amount of text a model can read in one call, measured in tokens. It holds the system prompt, tool descriptions, your goal, every step, and every tool result so far. Tool results usually grow fastest.

A bigger window does not fix this. The aim is the smallest set of useful information that makes the right action likely. One simple move: replace old tool results with a short note.

Here is something strange about agents: many of them get worse the longer they work. The part of your harness that decides what the model sees on each call is called context engineering. Tokens are small pieces of text, a bit shorter than a word on average. So the window holds much more than your question: the system prompt, the descriptions of all the tools, your goal, every step the model took, and every tool result so far. Tool results are usually the biggest part, and often useful for only a step or two. Once the model has used a file's content, replace it with a short note.

### Go deeper (only if the learner asks)
A bigger window does not fix this. Engineers have reported that models can do worse as the input gets longer, even on simple tasks. Anthropic's post "Effective context engineering for AI agents" (September 2025) describes context as a limited resource with smaller and smaller returns. The aim is not to include everything. It is to find the smallest set of useful information that makes the right action likely.

You do not need all six in every agent. Start with the simplest one that fixes your problem.

1. **A clear, short system prompt.** These are the standing instructions at the start of every call. Do not fill them with one rule for every past failure, and do not keep them so vague they say nothing. Say what the agent is for, how to behave, and what to do when unsure. Add a line only when a real failure shows you need it. ("Prompt Engineering" goes deeper.)
2. **Load information just in time.** Do not paste whole documents at the start. Keep short references such as file paths, and let the agent fetch what it needs with a tool.
4. **Compact the history.** When the context is nearly full, ask the model to write a short summary of the work so far, and start a new context from that summary. A summary always loses detail, so keep decisions, open problems and file names, and drop raw outputs.
5. **Keep notes outside the context.** Let the agent write progress notes to a file and read them later. That leads straight into "Memory and State".
6. **Use helper agents with clean windows.** A helper does a big, messy job in its own context and returns only a short result. That is the lesson on multi-agent systems.

Teacher note (question): Your agent is at step 30 with ten big file contents from earlier steps. What do you cut first? A) The user's goal B) The system prompt C) The old tool results D) The newest result
Teacher note (hint): Which text is big and probably already used? Then ask instead: "Do you still need a file you read 25 steps ago, in full?"
Teacher note (answer): C. Cut old tool results; keep the goal, the system prompt and the newest results.

## Code

`clear_old_results` keeps only the two newest tool results.

```python
messages = [{"role": "user", "content": "Which file is longest?"}]
for name in ["a.py", "b.py", "c.py", "d.py"]:
    messages.append({"role": "tool", "content": name + " " + "x" * 500})

def size(ms):
    return sum(len(m["content"]) for m in ms)

def clear_old_results(ms, keep=2):
    results = [m for m in ms if m["role"] == "tool"]
    for m in results[:-keep]:
        m["content"] = "[old result removed]"

print("before:", size(messages))
clear_old_results(messages)
print("after:", size(messages))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
before: 2042
after: 1072
```

Teacher note (question): Roughly how big is the second number compared with the first: about the same, about half, or almost nothing?
Teacher note (hint): How many of the four big results survive?
Teacher note (answer): About half: two of the four results are kept.

## Break

Second problem: a different trimming function makes things much smaller, but the agent then has no idea what it was asked to do.

```python
messages = [{"role": "user", "content": "Find the longest file"},
            {"role": "tool", "content": "a.py: 6 lines"},
            {"role": "tool", "content": "b.py: 44 lines"},
            {"role": "tool", "content": "c.py: 18 lines"}]

def trim(ms, keep=2):
    for m in ms[:-keep]:
        m["content"] = "[removed]"

trim(messages)
for m in messages:
    print(m["role"], "-", m["content"])
```

Output of the broken code:

```text
user - [removed]
tool - [removed]
tool - b.py: 44 lines
tool - c.py: 18 lines
```

Teacher note (question): Change 1 to 3 lines so only old tool results are removed, never the goal.
Teacher note (hint): Each message says what kind it is.
Teacher note (answer): Only replace the content when the role is "tool".

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-        m["content"] = "[removed]"
+        if m["role"] == "tool":
+            m["content"] = "[removed]"
```

Teacher note (output after the fix):
```text
user - Find the longest file
tool - [removed]
tool - b.py: 44 lines
tool - c.py: 18 lines
```

## Wrap

You can now control what the model sees during a run. One part is still left: the words you write yourself. Next, "Prompt Engineering for Agents".

### Go deeper (only if the learner asks)
Because your loop sends the same beginning at every step, some providers can reuse their earlier work on it. This is called prompt caching. If the start of the request is exactly the same as a recent one, the call can be cheaper and faster.

Not every provider does this, and the ones that do work in different ways, so read the guide of the provider you use. Two rules follow, and they are good habits with any provider. Keep the start stable and add new things at the end. And be careful with anything that changes early, such as a timestamp in the system prompt, because one early change can make everything after it miss the cache.

There are limits. The cache expires after a short time, and prices change, so check the current documentation. There is also a real tension: caching likes a past that never changes, while trimming changes the past on purpose. If you trim, do it in larger steps and less often.

Teacher note (question): In one line: why can a longer context make an agent worse?
Teacher note (hint): Where does the important information end up?
Teacher note (answer): The important facts get buried under old results, and each call costs more.
