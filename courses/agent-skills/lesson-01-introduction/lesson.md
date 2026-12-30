# Lesson 1: Introduction

Goal: Know what an agent skill is, and why only a small part of it is read at the start.

Format: question-led

## Problem
Teacher note: Tell the story in a few sentences. Show no solution. Question: "What would you do so the agent works your way every time?" Hint: think of what you give a new coworker on day one. Answer: any guess is fine; do not correct it, link to it in the next stage.

A team asks an AI agent to summarise its weekly meeting. Monday's notes come back as a list. Tuesday's come back as a paragraph. On Wednesday the agent invents an owner for a task that nobody took.

The agent is not bad at its job. It does not know how this team works.

What would you do?

## Concept
Teacher note: Link to their guess in one sentence, then explain and ask. Question: "What does the agent see about your skill at the start? A) every instruction B) the name and description C) nothing until you paste it D) only the scripts". Hint: with many skills, a huge prompt would be a problem. Second question if wrong: "You have many skills. Which part of each is short enough to always keep in view? A) its title and summary line B) its whole text C) its extra files D) its programs" (A). Answer: B.

The team writes one page: the steps, the format and the mistakes to avoid. It puts the page in its own folder. That folder is a **skill**.

A skill is a folder with one required file, `SKILL.md`. The file has a short name and description at the top, and your instructions below. The agent sees the name and description of every skill at the start. When a request matches one, the agent loads the full instructions and follows them.

## Code
Teacher note: Show the code, not the output. Question: "Before you run it, which lines will it print?" Let them predict, then let them run it in a file they create themselves (python skill_start.py) and say what they saw. Call next_stage only after they report the run. Hint: look at which keys the print line reads. Answer: one line with the name and description, then 61 characters; the instructions are not printed.

```python
SKILL = {
    "name": "meeting-notes",
    "description": "Summarises meeting notes. Use for transcripts.",
    "body": "List decisions. List action items. Never invent an owner.",
}

def at_start(skill):
    return f"{skill['name']}: {skill['description']}"

print(at_start(SKILL))
print(len(at_start(SKILL)), "characters read at the start")
```

Expected output:

```text
meeting-notes: Summarises meeting notes. Use for transcripts.
61 characters read at the start
```

## Break
Teacher note: The learner edits the two values; you do not. Question: "Can you move the lines so the start stays small?" Hint: which part is always read, and which only when the job arrives? Answer: set description back to a short line such as "Summarises meeting notes. Use for transcripts." and put the steps in body.

Someone puts all the instructions in the description. Now a page of rules is read at the start, for every request, even for jobs that have nothing to do with meetings. With many skills the prompt becomes huge.

Add this below your code and run it:

```python
heavy = {
    "name": "meeting-notes",
    "description": "Summarises meeting notes. Read all text first. List decisions. List action items with an owner. Never invent an owner. Use short lines.",
    "body": "",
}
print(len(at_start(heavy)), "characters read at the start")
```

Expected output:

```text
150 characters read at the start
```

Fix `heavy` by writing 1 to 3 lines: keep the description short and move the instructions into the body.

## Wrap
Teacher note: Question: "In one line: why does a skill keep its instructions out of the description?" Hint: what is read for every request? Answer: the name and description are always read, so they must stay small; the body is loaded only when the job needs it.

You built the smallest idea of a skill: a short label that is always read, and instructions that wait.

In one line, why should the instructions not sit in the description?

Next, in "The Anatomy of a Skill": a skill can be written well and still be ignored without any error. You will find out why.
