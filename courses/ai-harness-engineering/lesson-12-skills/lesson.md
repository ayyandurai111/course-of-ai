# Lesson 12: Skills: Teaching Your Agent New Know-How

Goal: Package know-how in small folders that your agent loads only when a task needs it.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A developer adds how to write a status report to her system prompt. Then how to review code, write release notes, answer customer emails, read a spreadsheet. After two months the prompt is forty pages long. Every call carries all forty pages, even for "what does config.py do?".

Teacher note (question): How would you keep all that know-how without sending it every time?
Teacher note (hint): You do not carry a whole library to read one page. What helps you find the right book?
Teacher note (answer): Put each job in its own folder with a one-line label; show the labels always, open a folder only when the job matches.

## Concept

The agent is slower and costs more. Every single call now carries all forty pages. She fixes it by putting each job in its own folder.

A **skill** is a folder with a file called `SKILL.md`: a short header with a name and a description, then instructions. Loading happens in layers, called **progressive disclosure**: first only the labels, then the instructions when a task matches, then extra files when needed.

A skill is not a seventh part of the harness. It manages context and tools. The description is the most important line you will write.

### Go deeper (only if the learner asks)
Anthropic introduced Agent Skills in October 2025, and in December 2025 published the format as an open standard, so other agents can use the same folders.

How is a skill different from things you already know? A **tool** ("Tool Design") is an action the model can ask for. **MCP** ("MCP") is how tools are connected. The **system prompt** ("Prompt Engineering") is always there. **Memory** ("Memory and State") is what happened before. A skill is know-how: instructions and resources for one kind of job, which sit on the shelf until needed.

The idea that makes skills work is loading in layers, called **progressive disclosure**.

**Layer 1: the label.** At the start, the agent sees only each skill's name and description. The open standard puts this at roughly 100 tokens per skill. Fifty skills cost a few thousand tokens, not forty pages.

**Layer 2: the instructions.** When the agent decides a task matches a skill, it loads the whole `SKILL.md`. The standard suggests keeping it under 5,000 tokens, and under 500 lines.

**Layer 3: the extra files.** If the instructions point to another file, such as a format guide, the agent loads that only when it reaches that point. Scripts can be even cheaper: an agent that can run code can use a script without reading it into its context at all.

This is the "Context Engineering" rule again: the smallest set of information that makes the right action likely.

The **name** is at most 64 characters, uses only lowercase letters, numbers and hyphens, does not start or end with a hyphen, has no two hyphens in a row, and must be the same as the folder name. So `report-writing` is fine, and `Report_Writing` is not.

The agent reads only the description to decide whether to load the skill. So it must say two things: what the skill does, and when to use it.

Teacher note (question): What does the agent see about a skill before it decides to load it? A) The whole folder B) Only the name and description C) Nothing D) Only the scripts
Teacher note (hint): Think of the label on a folder. Then ask instead: "If it read every skill in full first, what would you have saved?"
Teacher note (answer): B. Only the name and description.

## Code

Count the characters sent with and without loading in layers.

```python
skills = {"report-writing": "R" * 2000,
          "code-review": "C" * 2000,
          "release-notes": "N" * 2000}

labels = ", ".join(skills)
everything = sum(len(body) for body in skills.values())
print("all in the prompt:", everything)
print("labels only:", len(labels))
print("labels + one skill:", len(labels) + len(skills["code-review"]))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
all in the prompt: 6000
labels only: 42
labels + one skill: 2042
```

Teacher note (question): Order the three numbers from smallest to largest.
Teacher note (hint): Labels are just the three names.
Teacher note (answer): Labels only, then labels plus one skill, then everything.

## Break

Second problem: the skill exists but is never loaded. Its description does not say when to use it.

```python
skill = {"name": "find-todos",
         "description": "Helps with notes."}

def should_load(question):
    words = skill["description"].lower().strip(".").split()
    return any(w in question.lower() for w in words if len(w) > 3)

print(should_load("Where are the TODO items?"))
```

Output of the broken code:

```text
False
```

Teacher note (question): Rewrite the description line so it says what the skill does and when to use it, and the question loads it.
Teacher note (hint): Which words would a person really use when they need this?
Teacher note (answer): For example: "Finds TODO items in files. Use when the person asks about TODO or unfinished work."

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-         "description": "Helps with notes."}
+         "description": "Finds TODO items. Use when asked about TODO or unfinished work."}
```

Teacher note (output after the fix):
```text
True
```

## Wrap

You wrote these skills yourself, so you trust them. What about a skill you downloaded? Next, "Skills in Practice".

### Go deeper (only if the learner asks)
Not everything should be a skill. A rule the agent needs on every single call belongs in the system prompt. A one-time instruction belongs in the goal. A fact about what happened belongs in memory. A new action belongs in a tool. Use a skill for know-how that is repeated, needs several steps or files, and is only needed for some jobs. If you have only one or two such jobs, a skill may be more folders than you need. A longer system prompt is simpler, and you can move to skills when it starts to hurt.

- Poor: "Helps with reports."
- Good: "Writes a short, checkable status report about the files in a folder. Use when the person asks for a report, a summary of the project, or a status update, not for a single quick question."

The poor one cannot tell the agent when to load it, or when not to. The good one even says what it is not for. The standard also has optional fields such as `license`, `compatibility` and `metadata`. You do not need them here.

Teacher note (question): In one line: why is the description the most important line of a skill?
Teacher note (hint): What is the only thing read before the decision?
Teacher note (answer): The agent decides whether to load the skill from the description alone.
