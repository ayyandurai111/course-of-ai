# Lesson 9: Planning, Orchestration, and Multi-Agent Systems

Goal: Plan big jobs, and split them between a lead agent and helper agents with clean contexts.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A developer asks her agent to review a project with forty files and write a report. The agent reads file after file. By file twenty-five its context is full of code it no longer needs, and the report is thin and vague.

Teacher note (question): Forty files are too much to hold at once. What would a team do? A) Share the files among people and collect short reports B) One person reads faster C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Give parts to helpers; each reads its files and sends back a short summary; the lead writes the report from the summaries.

## Concept

Say she builds it differently. A lead agent splits the project into four parts and hands each to a helper. Each helper reads its files and sends back five lines. The lead writes the report from four short summaries. The report is better, and the lead's context never got crowded.

The helpers did not know more than the first agent. They just did the reading in separate rooms.

A helper, also called a subagent, is not magic. It is the same loop, started with a fresh messages list. You give it a task, it works with its own context, and it returns an answer. The lead never sees the helper's steps, only its final answer. That gives **clean context** and the chance to work in parallel.

A helper can read twenty files and the lead only receives a short summary. Helpers that do not depend on each other can run at the same time.

**Letting the lead make the split.** In her new design the lead chooses the parts. Ask it for JSON, so your code can read the answer:

    plan = ask([{"role": "user", "content":
        "Split these files into groups. Reply with only a JSON list "
        "of lists of names: " + ", ".join(files)}]).content
    try:
        groups = json.loads(plan)
    except json.JSONDecodeError:
        groups = [[name] for name in files]

Models sometimes add words around the JSON, so always have a fallback. Check that the names are real before you use them.

**A helper that uses tools** is your loop from "The Agent Loop" inside a function. It starts its own list and returns only the final text:

    def helper(task):
        messages = [{"role": "user", "content": task}]
        for step in range(6):
            msg = ask(messages, tools=tools)
            messages.append(msg.model_dump(exclude_none=True))
            if not msg.tool_calls:
                return msg.content
            messages += run_requests(msg.tool_calls)
        return "Error: step limit reached"

`run_requests` stands for your code that runs each request and returns the `tool` messages.

### Go deeper (only if the learner asks)
Planning means deciding what to do before you do it. There are three common ways, from simple to complex.

The simplest is to do nothing special: the model thinks a little before each action and the loop from "The Agent Loop" does the rest. For short jobs this is enough, and you should try it first.

The second is to **write the plan first**. Ask the model for a short numbered list before it starts, and keep the list in view, for example in a task list or notes file as in "Memory and State". A written plan helps on long jobs because it survives trimming and compaction ("Context Engineering") and keeps the agent from drifting. Its weakness is that plans can be wrong, so let the agent change the plan when it learns something new.

The third is to **split the job between agents**: a lead agent makes the plan and gives parts of it to helpers. This is the orchestrator-worker pattern.

You may also read about "workflows" and "agents". An agent is a system where the model decides the path as it goes. Many good products mix both: fixed code for what you can predict, an agent for what you cannot.

Anthropic described this in "How we built our multi-agent research system". A lead agent plans and starts several helpers, each with its own context window. On Anthropic's internal research test, a lead-and-helper setup beat a single agent by 90.2%, mostly on broad questions with many independent parts. They also reported about fifteen times more tokens than an ordinary chat. That is one company's own test, so do not expect the same numbers for your task. But the cost is real: more agents means more tokens, and so more money.

Teacher note (question): What does the lead receive from a helper? A) Every file the helper read B) The helper's whole message list C) Nothing at all D) Only the helper's final answer
Teacher note (hint): The helper has its own messages list. Then ask instead: "Why would copying all the helper's reading back defeat the point?"
Teacher note (answer): D. Only the final answer.

## Code

Three real helper calls run at the same time, each with its own short context. The lead gets only their one-line reports.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import os
from concurrent.futures import ThreadPoolExecutor
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

files = {"cart.py": "total = round(total, 2)",
         "tax.py": "tax = int(price * 0.18)",
         "user.py": "name = name.strip()"}

def helper(name, code):                    # a fresh messages list each time
    task = (f"File {name}: {code}\nDoes it round or cut a price? "
            "Answer in under 10 words.")
    return f"{name}: {ask([{'role': 'user', 'content': task}]).content}"

with ThreadPoolExecutor(max_workers=3) as pool:       # helpers work together
    reports = list(pool.map(helper, files, files.values()))

print(len(reports), "helpers finished")
final = ask([{"role": "user", "content": "Write a 2 line review from:\n" +
              "\n".join(reports)}])
print(final.content)
```

How to read it:

- `helper` sends one file in its own short message list.
- `ThreadPoolExecutor` runs the three helpers at the same time.
- `reports` holds one short line from each helper.
- The last call gets only those lines, not the files.

About running them together: a **thread** lets one call wait while another starts. `pool.map(helper, files, files.values())` calls `helper(name, code)` once for each file, and returns the results in the same order. `max_workers=3` allows three at a time. If one helper raises an error, you get that error when `list(...)` collects the results, so catch errors inside `helper` if the others should still count.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
3 helpers finished
cart.py and tax.py change prices by rounding or cutting.
user.py is fine.
```

Teacher note (question): How many model calls happen in total?
Teacher note (hint): Count the helpers, then the lead.
Teacher note (answer): Four: three helpers and one lead.

## Wrap

A good task says what to look at, what to find out, what to return, and when to stop. Your agent has gathered a lot of power, and each ability is also a way for something to go wrong. Next, "Safety, Permissions, and Sandboxing".

### Go deeper (only if the learner asks)
Not every job should be split. The team at Cognition, who build a coding agent, argued in 2025 in "Don't Build Multi-Agents" that parallel agents make hidden choices. Their example: ask one agent to build the background of a game and another to build the bird. Each makes its own choices about style, and the two parts do not fit together. Actions carry implicit decisions, and conflicting decisions give bad results. About ten months later they wrote a follow-up, "Multi-Agents: What's Actually Working", saying they now ran multi-agent systems that work in practice. One finding was surprising: a review agent worked best when it did not share context with the coding agent. So the field has not settled this, and the advice may change again.

A safe rule for now: helpers that read and report are low risk, because two readers cannot conflict. Helpers that write are riskier, because they can make clashing choices. Start with reading helpers. If you need several writers, give each its own clear part and make one agent the owner of the final result.

**Handing over work well.** A helper cannot see your conversation. It knows only what you put in the task. Vague tasks lead to wasted or repeated work. A good task says what to look at, what to find out, what to return, and when to stop. Compare "Look at the code." with "Read the files in the folder `billing/`. Find every place where a price is rounded. Return a list of file name and line number, one per line, with a few words about each. Stop after reading at most 10 files." The second is the "Tool Design" habit again: a description written for a reader who knows nothing else. Also say how long the answer should be, since it goes into the lead's context.

Teacher note (question): In one line: why use a helper for reading many files?
Teacher note (hint): Whose context fills up?
Teacher note (answer): The reading happens in the helper's context, and the lead only gets a short result.
