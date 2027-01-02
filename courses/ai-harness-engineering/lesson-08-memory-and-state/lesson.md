# Lesson 8: Memory and State

Goal: Give the agent a memory that survives after a run ends, and learn what to remember and what to forget.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A developer asks her agent to build a small app over several days. Each morning she starts a new run. Each morning the agent re-reads the files, re-decides how things should work, and sometimes redoes parts that were already finished.

Teacher note (question): Every morning the agent starts with no idea of yesterday. What would you do for a coworker like that? A) Leave a short note B) Explain everything again each day C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): At the end of a run, save a short note; at the start of the next run, read it.

## Concept

The work happens in separate sessions, and each new session begins with no memory of the last one. One change fixes it: at the end of each run, the agent writes a short note about what it did and what comes next, and at the start of each run it reads that note. After that, every morning begins where the last one stopped.

**State** is what your program keeps during one run; when the run ends, it is gone. **Memory** is what you keep for later runs. Most of the time, memory is a file that survives after the run ends: the agent writes what it did and what comes next, and reads it first next time.

State is what your program keeps track of right now, during one run: the messages list, the step count, the tools it can use. When the run ends, state is gone.

**Saving and loading the note.** Her morning note is a file, and your program needs three moves for it.

1. Check that it exists. On the first day it does not.
2. Read it at the start of a run.
3. Write it at the end.

Here are all three:

    path = "notes.md"
    notes = "nothing yet"
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            notes = f.read()
    with open(path, "a", encoding="utf-8") as f:
        f.write("Done: login page. Next: password reset.\n")

Mode `"a"` adds to the end. Mode `"w"` erases the file first. If the program stops in the middle of a `"w"`, you can be left with half a file. So write a temporary file, then swap it in:

    with open(path + ".tmp", "w", encoding="utf-8") as f:
        f.write(new_notes)
    os.replace(path + ".tmp", path)

`os.replace` moves the new file over the old one in one step (guaranteed on Mac and Linux). A reader then finds the old notes or the new notes. Keep both files in the same folder.

For clear fields, save JSON: `json.dump(tasks, f)` writes a list or dictionary, and `json.load(f)` reads it back. A broken file raises `json.JSONDecodeError`.

To let the model write the note itself, give it a `save_note` tool (the 3 steps from "Tool Design") whose function does the `"a"` write.

### Go deeper (only if the learner asks)
There are three common places for memory, and the simplest is often best.

**Plain files.** A Markdown or text file of notes is easy to read, edit by hand and check. You can open it and see exactly what the agent "knows". Anthropic's long-running agent design used a progress file together with the git history, so a fresh session could quickly see what had been done.

**Structured data**, like a JSON file or small database, for things with clear fields, such as a task list where each task is done or not done. One team said they chose JSON for a task list because their models were less likely to overwrite it by mistake than a Markdown file. Treat that as one team's experience, not a rule, but it shows that the format changes how the model behaves.

**A search store**, often a vector database. You put a large amount of text in it and the agent searches it when needed. It is useful when you have far more text than you could ever load, but it is the most complex option and the hardest to inspect. Start with a file, and move to a search store only when your notes become too large to load.

There is also a ready-made option: some providers offer a built-in memory tool, where the model asks to view, create, edit or delete files in a `/memories` folder and your own code carries out those requests. It is new, so check the documentation of your provider.

Good notes are things that were hard to find out or cost effort to decide: a choice that was made and why, how to run the tests, where an important file is, what the user prefers, and what is done and what is next. Poor notes are raw tool output, guesses written as if they were facts, and anything secret. Do not save passwords, keys or personal information you do not need. If your agent works with other people's data, think about asking first, and let users see and delete what is stored about them.

Teacher note (question): Where should a beginner keep an agent's notes first? A) Only in the messages list B) In a plain text file C) Inside the model D) In a vector database right away
Teacher note (hint): It should survive the run and be easy to check by hand. Then ask instead: "Which choice can you open and read yourself?"
Teacher note (answer): B. A plain file is easy to read, edit and check.

## Code

Two separate calls to a real model. The only link between them is a notes file.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import os, tempfile
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

path = os.path.join(tempfile.mkdtemp(), "notes.md")

def run(day, message):
    notes = open(path).read() if os.path.exists(path) else "nothing"
    reply = ask([{"role": "system", "content": "Your notes: " + notes +
                  " Answer in one short line."},
                 {"role": "user", "content": message}]).content
    print(f"day {day}:", reply)
    with open(path, "a") as f:             # the harness saves the memory
        f.write(message + "\n")

run(1, "I finished the login page. Next is password reset.")
run(2, "What should I do today?")
```

How to read it:

- `path` is a notes file that lives outside the model.
- `run` reads the notes into the system message before the call.
- After the call, your program appends what you said to the file.
- The two calls share no `messages` list.

One thing to change in your own agent: `tempfile.mkdtemp()` makes a new, empty folder on every program run, which keeps this demo clean. For memory that lasts until tomorrow, use a fixed path such as `"notes.md"`. To stop the notes growing without end, load only the last lines: `"\n".join(notes.splitlines()[-20:])`.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
day 1: Good work. Next is password reset.
day 2: Work on the password reset.
```

Teacher note (question): On day 2, how can the model know what you did on day 1?
Teacher note (hint): The model remembers nothing by itself.
Teacher note (answer): The harness reads the notes file into the prompt.

## Wrap

That is a complete single agent. But some jobs are too big for one context. Next, "Planning, Orchestration, and Multi-Agent Systems".

### Go deeper (only if the learner asks)
Memory has three quiet problems. It can be **wrong**, because the agent may have made a mistake when it wrote the note. And it can be **dangerous**: whatever the agent writes goes back into the context of every future run. If a bad web page tricked the agent into saving an instruction as a "note", that instruction comes back again and again. Memory is input, so treat it with the same care as any other input.

And forgetting is part of the job. A memory that only grows becomes a new version of the "Context Engineering" problem. After a hundred runs your notes file is too big to load and full of things that are no longer true. Decide in advance how it stays small: load only the newest notes, merge and shorten old ones now and then, or delete notes that are done.

Teacher note (question): In one line: why does the agent need notes kept outside the model?
Teacher note (hint): What does the model remember between two calls?
Teacher note (answer): The model has no memory between calls, so the program must save notes and send them again.
