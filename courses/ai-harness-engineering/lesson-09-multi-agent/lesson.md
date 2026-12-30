# Lesson 9: Planning, Orchestration, and Multi-Agent Systems

Goal: Plan big jobs, and split them between a lead agent and helper agents with clean contexts.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A developer asks her agent to review a project with forty files and write a report. The agent reads file after file. By file twenty-five its context is full of code it no longer needs, and the report is thin and vague.

Teacher note (question): How would you split this job?
Teacher note (hint): How would a team lead do it with four people?
Teacher note (answer): Give parts to helpers; each reads its files and sends back a short summary; the lead writes the report from the summaries.

## Concept

Say she builds it differently. A lead agent splits the project into four parts and hands each to a helper. Each helper reads its files and sends back five lines. The lead writes the report from four short summaries. The report is better, and the lead's context never got crowded.

The helpers did not know more than the first agent. They just did the reading in separate rooms.

A helper, also called a subagent, is not magic. It is the same loop, started with a fresh messages list. You give it a task, it works with its own context, and it returns an answer. The lead never sees the helper's steps, only its final answer. That gives **clean context** and the chance to work in parallel.

A helper can read twenty files and the lead only receives a short summary. Helpers that do not depend on each other can run at the same time.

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

Each helper reads ten files and returns one line.

```python
files = {f"file{i}.py": "x" * 1000 for i in range(40)}

def helper(names):
    seen = sum(len(files[n]) for n in names)    # its own context
    return f"checked {len(names)} files, {seen} chars"

names = list(files)
reports = [helper(names[i:i + 10]) for i in range(0, 40, 10)]

print("lead receives", sum(len(r) for r in reports), "chars")
print("one agent would hold", sum(len(t) for t in files.values()))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
lead receives 116 chars
one agent would hold 40000
```

Teacher note (question): Which is bigger, and by roughly how much: about 2 times, or far more than 100 times?
Teacher note (hint): Each helper sends back one short sentence.
Teacher note (answer): The single agent holds 40000 characters; the lead receives about a hundred, far more than 100 times less.

## Break

Second problem: a helper returns everything it read. Its answer goes into the lead's context, so the crowding comes back through a side door.

```python
def helper():
    return [f"file{i}.py: some finding" for i in range(1, 51)]

MAX_LINES = 8

def ask_helper():
    answer = helper()
    return answer

result = ask_helper()
print(len(result), "lines reach the lead")
```

Output of the broken code:

```text
50 lines reach the lead
```

Teacher note (question): Change 1 line so at most MAX_LINES lines reach the lead.
Teacher note (hint): You can cut a list to its first items.
Teacher note (answer): Return answer[:MAX_LINES]. (In a real agent, also tell the helper in its task how long the answer should be.)

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-    return answer
+    return answer[:MAX_LINES]
```

Teacher note (output after the fix):
```text
8 lines reach the lead
```

## Wrap

A good task says what to look at, what to find out, what to return, and when to stop. Your agent has gathered a lot of power, and each ability is also a way for something to go wrong. Next, "Safety, Permissions, and Sandboxing".

### Go deeper (only if the learner asks)
Not every job should be split. The team at Cognition, who build a coding agent, argued in 2025 in "Don't Build Multi-Agents" that parallel agents make hidden choices. Their example: ask one agent to build the background of a game and another to build the bird. Each makes its own choices about style, and the two parts do not fit together. Actions carry implicit decisions, and conflicting decisions give bad results. About ten months later they wrote a follow-up, "Multi-Agents: What's Actually Working", saying they now ran multi-agent systems that work in practice. One finding was surprising: a review agent worked best when it did not share context with the coding agent. So the field has not settled this, and the advice may change again.

A safe rule for now: helpers that read and report are low risk, because two readers cannot conflict. Helpers that write are riskier, because they can make clashing choices. Start with reading helpers. If you need several writers, give each its own clear part and make one agent the owner of the final result.

**Handing over work well.** A helper cannot see your conversation. It knows only what you put in the task. Vague tasks lead to wasted or repeated work. A good task says what to look at, what to find out, what to return, and when to stop. Compare "Look at the code." with "Read the files in the folder `billing/`. Find every place where a price is rounded. Return a list of file name and line number, one per line, with a few words about each. Stop after reading at most 10 files." The second is the "Tool Design" habit again: a description written for a reader who knows nothing else. Also say how long the answer should be, since it goes into the lead's context.

Teacher note (question): In one line: why use a helper for reading many files?
Teacher note (hint): Whose context fills up?
Teacher note (answer): The reading happens in the helper's context, and the lead only gets a short result.
