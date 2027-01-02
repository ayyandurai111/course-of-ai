# Lesson 2: The Anatomy of a Skill

Goal: Know the strict rules of SKILL.md and fix a skill that breaks them.

Format: question-led

## Problem
Teacher note: Tell the story, give no rule yet. Question: "The agent never uses the skill and shows no error. What would you check first? A) the computer's speed B) the exact names of the file, the folder and the skill C) Not sure". Hint: do not hint or retry. Answer: any choice is fine.

A developer writes a skill and puts it in her agent's skills folder. Nothing happens. The agent never uses it, and there is no error.

What would you check first?

## Concept
Teacher note: Link to their guess. Question: "A folder called pdf-tools has a SKILL.md whose name is PDF_Tools. What is true? A) It works B) Only the capital letters are a problem C) It breaks the name rules and does not match the folder". Hint: read the allowed characters again. Second question if wrong: "Which name is allowed? A) Weekly_Report B) weekly--report C) weekly-report" (C). Answer: C.

A skill is simple, but the rules are strict, and a broken skill often fails silently.

- The file is named exactly `SKILL.md`. Her file was `skill.md`.
- The top of the file, between two `---` lines, is the **frontmatter**. Below it is the **body**.
- `name` is required: at most 64 characters, only lowercase letters, digits and hyphens, no hyphen at the start or the end, no two hyphens in a row. It must match the folder name.
- `description` is required: at most 1,024 characters. It says what the skill does and when to use it.

A whole small skill, in the folder `pdf-tools`:

    ---
    name: pdf-tools
    description: Splits and merges PDF files. Use for PDF work.
    ---
    Use the steps below.

To write a skill like this by hand: make the folder `pdf-tools`, make a text file `SKILL.md` inside it, then type the frontmatter and the body. The frontmatter is written in **YAML**, a simple format of `key: value` lines. Where the skill folder goes depends on the agent, so check its documentation.

The name rules are exact, so plain code can check them. A **regular expression** (regex) is a pattern that text can be tested against. Python's `re` module runs it.

    import re
    rule = r"[a-z0-9]+(-[a-z0-9]+)*"
    print(bool(re.fullmatch(rule, "weekly-report")))   # True
    print(bool(re.fullmatch(rule, "weekly--report")))  # False
    print(bool(re.fullmatch(rule, "PDF_Tools")))       # False

Read the pattern from left to right:

1. `[a-z0-9]+` is one or more lowercase letters or digits.
2. `(-[a-z0-9]+)` is one hyphen followed by at least one letter or digit.
3. `*` means that group may appear zero or more times.

So a hyphen can never be first, last or doubled. `fullmatch` returns a match only if the **whole** text fits the pattern, and `None` if not. `re.search` would accept `PDF_Tools`, because a small part of it (`ools`) fits. The pattern does not count characters, so the limit needs `len(name) > 64` as well.

### Go deeper (only if the learner asks)
**What a skill folder can hold**

    pdf-tools/
      SKILL.md        required
      scripts/        programs the agent may run
      references/     longer notes, read when needed
      assets/         templates and other files

**Why the rules are strict.** An agent finds skills by reading this frontmatter. A wrong file name, a missing `---` or a broken field can make it skip the skill with no message. That is why a checker helps.

**Common breaks**
- `skill.md` in place of `SKILL.md`.
- Text before the first `---`.
- A name with capitals, spaces or underscores.
- A folder name that differs from `name`.
- A colon inside an unquoted description, which can break the YAML. Put the text in quotes.

**Optional fields** such as `license`, `compatibility` and `metadata` exist in the Agent Skills format. Support varies between agents, so check the one you use.

**Limits of the sample checker.** It looks at the name, the folder match and whether a description exists. It does not check the description length, the `---` lines or the YAML itself. You can add those checks.

## Code
Teacher note: Show the code, not the output. Question: "If the model writes name: PDF Tools, what stops that file from being used by mistake?" Then they run it and report. Call next_stage only after the run. Hint: what does check return? Answer: check reports the problems; the model may write anything, so plain code must test it.

A real model writes a `SKILL.md`; your program saves it as a real file and a checker tests it. A checker finds in a second what can cost an hour.

### Setup (once)

1. Make a free account at build.nvidia.com and create an API key. The free API has rate limits and is meant for learning.
2. Install the package: `pip install openai`
3. Set the key in your own terminal. Never paste it into the chat or into your code.
   Windows PowerShell: `$env:NVIDIA_API_KEY="your key"`
   Mac or Linux: `export NVIDIA_API_KEY="your key"`

Models on the free API change. If you get an error that the model is not found, pick one with tool calling on build.nvidia.com and set it in `NVIDIA_MODEL`.

```python
import os, re
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def chat(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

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

ask = ("Write a SKILL.md for a skill that splits and merges PDF files. Start with "
       "--- lines holding name: and description:, then short steps. Only the file.")
reply = chat([{"role": "user", "content": ask}]).content
text = re.sub(r"^```\w*|```$", "", reply.strip()).strip()

os.makedirs("pdf-tools", exist_ok=True)
with open("pdf-tools/SKILL.md", "w", encoding="utf-8") as f:
    f.write(text)

print(text)
print("model's file:", check("pdf-tools", text))
broken_name = re.sub(r"(?m)^name:.*$", "name: PDF_Tools", text)
print("renamed PDF_Tools:", check("pdf-tools", broken_name))
```

How to read it:

- `check` tests the name, the folder match and the description, using plain code.
- The model is asked for the file, and its reply is cleaned of code fences.
- The text is saved as `pdf-tools/SKILL.md`, the exact name an agent looks for.
- The last lines check the model's file, then a copy with a bad name.

That is the short view. Later lessons use the same `chat` function, so here is the model call piece by piece.

1. A **model call** sends messages to a model on a server and gets a reply. `OpenAI(...)` makes the **client**, the object that sends it. The library is from OpenAI, but `base_url` points it to NVIDIA, which accepts the same kind of request.
2. `os.environ["NVIDIA_API_KEY"]` reads the key you set in the terminal, so it is never in the file. A `KeyError` means it is not set in this terminal.
3. `model` is the model's name. `os.environ.get(...)` uses your `NVIDIA_MODEL` if set, else the name written here.
4. `messages` is a list of dictionaries, each with a `role` and `content`. The roles are `system` (standing rules), `user` (the request), `assistant` (an earlier reply of the model) and `tool` (a tool's result). This sample sends one `user` message.
5. `max_tokens` is the most the reply may use. A **token** is a small piece of text, often a word or part of one. If the limit is too low, the reply is cut off.
6. `extra_body` adds fields that the library does not define. Here it asks this NVIDIA model not to "think" at length first. Another model may not use it.
7. `**extra` passes any other settings you give `chat` on to the call.
8. `reply.choices[0].message` is the first reply. Its text is in `.content`.

The other new lines work on the text of the file:

- `re.search` looks for a pattern anywhere. With `re.M`, `^` means the start of any line. `name.group(1)` is the part in `( )`, the value after `name:`. With no such line, the name is empty and the check reports it.
- `re.sub(pattern, new, text)` replaces what fits. The first one removes the code fence (three backticks) a model may put around a file. The second swaps the name line; `(?m)` means the same as `re.M`.
- `os.makedirs(..., exist_ok=True)` makes the folder and does not fail if it is already there.

To run it, save the code as `check_skill.py` and type `python check_skill.py` in the terminal where you set the key.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
---
name: pdf-tools
description: Splits and merges PDF files. Use for PDF work.
---
1. Read the file names.
2. Split or merge as asked.
model's file: []
renamed PDF_Tools: ['bad name', 'name does not match folder']
```

## Wrap
Teacher note: Question: "In your own words: why check a skill before you use it?" Hint: What does your checker look at? Answer: A skill can look fine and still break a rule of the format, and a check finds that.

Your skill now follows the format. A real agent has more rules than this small checker, and specs change, so read the current version at agentskills.io.

In your own words, why check a skill before you use it?

Next, in "Descriptions That Trigger": a skill can pass every check and still never be chosen.
