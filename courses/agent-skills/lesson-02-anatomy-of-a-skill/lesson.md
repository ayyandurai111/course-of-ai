# Lesson 2: The Anatomy of a Skill

Goal: Know the strict rules of SKILL.md and fix a skill that breaks them.

Format: question-led

## Problem
Teacher note: Tell the story, give no rule yet. Question: "The agent never uses the skill and shows no error. What would you check first?" Hint: computers can be picky about names. Answer: any guess is fine.

A developer writes a skill and puts it in her agent's skills folder. Nothing happens. The agent never uses it, and there is no error.

What would you check first?

## Concept
Teacher note: Link to their guess. Question: "A folder called pdf-tools has a SKILL.md whose name is PDF_Tools. What is true? A) It works B) Only the capital letters are a problem C) It breaks the name rules and does not match the folder D) The folder should be renamed PDF_Tools". Hint: read the allowed characters again. Second question if wrong: "Which name is allowed? A) Weekly_Report B) -weekly C) weekly--report D) weekly-report" (D). Answer: C.

A skill is simple, but the rules are strict, and a broken skill often fails silently.

- The file is named exactly `SKILL.md`. Her file was `skill.md`.
- The top of the file, between two `---` lines, is the **frontmatter**. Below it is the **body**.
- `name` is required: at most 64 characters, only lowercase letters, digits and hyphens, no hyphen at the start or the end, no two hyphens in a row. It must match the folder name.
- `description` is required: at most 1,024 characters. It says what the skill does and when to use it.

## Code
Teacher note: Show the code, not the output. Question: "What will the two print lines show?" Then they run it and report. Call next_stage only after the run. Hint: check each rule against PDF_Tools. Answer: an empty list, then two problems.

A checker finds in a second what can cost an hour.

```python
import re

def check(folder, text):
    problems = []
    name = re.search(r"^name: *(.*)$", text, re.M)
    name = name.group(1) if name else ""
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", name) or len(name) > 64:
        problems.append("bad name")
    if name != folder:
        problems.append("name does not match folder")
    if not re.search(r"^description: *\S", text, re.M):
        problems.append("no description")
    return problems

good = """---
name: pdf-tools
description: Splits and merges PDF files. Use for PDF work.
---
Use the steps below."""

print(check("pdf-tools", good))
print(check("pdf-tools", good.replace("name: pdf-tools", "name: PDF_Tools")))
```

Expected output:

```text
[]
['bad name', 'name does not match folder']
```

## Break
Teacher note: The learner edits the frontmatter lines; you do not. Question: "Which lines will you change or add?" Hint: two rules are broken, and one is about something that is missing. Answer: name: release-notes and a line such as description: Writes release notes. Use for changelogs.

The names look fine now, but a second skill still fails silently. Add this below your code and run it:

```python
broken = """---
name: Release_Notes
---
Group the changes into New, Improved and Fixed."""

print(check("release-notes", broken))
```

Expected output:

```text
['bad name', 'name does not match folder', 'no description']
```

Fix the frontmatter by writing 1 to 3 lines, until the list is empty.

## Wrap
Teacher note: Question: "In one line: why check a skill before you use it?" Hint: what did the developer see when it failed? Answer: a broken skill often fails silently, so only a check tells you.

Your skill now follows the format. A real agent has more rules than this small checker, and specs change, so read the current version at agentskills.io.

In one line, why check a skill before you use it?

Next, in "Descriptions That Trigger": a skill can pass every check and still never be chosen.
