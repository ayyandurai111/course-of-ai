# Lesson 8: Memory and State

Goal: Give the agent a memory that survives after a run ends, and learn what to remember and what to forget.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A developer asks her agent to build a small app over several days. Each morning she starts a new run. Each morning the agent re-reads the files, re-decides how things should work, and sometimes redoes parts that were already finished.

Teacher note (question): What one change would you make?
Teacher note (hint): What would you leave on your desk for yourself before going home?
Teacher note (answer): At the end of a run, save a short note; at the start of the next run, read it.

## Concept

The work happens in separate sessions, and each new session begins with no memory of the last one. One change fixes it: at the end of each run, the agent writes a short note about what it did and what comes next, and at the start of each run it reads that note. After that, every morning begins where the last one stopped.

**State** is what your program keeps during one run; when the run ends, it is gone. **Memory** is what you keep for later runs. Most of the time, memory is a file that survives after the run ends: the agent writes what it did and what comes next, and reads it first next time.

State is what your program keeps track of right now, during one run: the messages list, the step count, the tools it can use. When the run ends, state is gone.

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

Two runs share one file, made in a temporary folder.

```python
import os, tempfile

path = os.path.join(tempfile.mkdtemp(), "notes.md")

def run(day, new_note):
    old = open(path).read().strip() if os.path.exists(path) else "nothing"
    print(f"day {day} starts knowing: {old}")
    with open(path, "a") as f:
        f.write(new_note + "\n")

run(1, "login page done")
run(2, "next: password reset")
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
day 1 starts knowing: nothing
day 2 starts knowing: login page done
```

Teacher note (question): What does each day say it knows when it starts?
Teacher note (hint): The file is written after it is read.
Teacher note (answer): Day 1 knows nothing; day 2 knows "login page done".

## Break

Second problem: a memory that only grows. After a hundred runs the notes file is too big to load and full of things that are no longer true.

A note can also be old, because the code changed after it was written, so put a date on each note and tell the agent to check before it trusts one.

```python
notes = [f"note {i}" for i in range(1, 101)]
LIMIT = 40

def load(notes):
    return notes

loaded = load(notes)
print(len(loaded), "notes loaded")
print("first:", loaded[0], "| last:", loaded[-1])
```

Output of the broken code:

```text
100 notes loaded
first: note 1 | last: note 100
```

Teacher note (question): Change 1 line in load so only the newest LIMIT notes are loaded.
Teacher note (hint): The newest notes are at the end of the list.
Teacher note (answer): Return notes[-LIMIT:].

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-    return notes
+    return notes[-LIMIT:]
```

Teacher note (output after the fix):
```text
40 notes loaded
first: note 61 | last: note 100
```

## Wrap

Decide in advance how memory stays small. That is a complete single agent. But some jobs are too big for one context. Next, "Planning, Orchestration, and Multi-Agent Systems".

### Go deeper (only if the learner asks)
Memory has three quiet problems. It can be **wrong**, because the agent may have made a mistake when it wrote the note. And it can be **dangerous**: whatever the agent writes goes back into the context of every future run. If a bad web page tricked the agent into saving an instruction as a "note", that instruction comes back again and again. Memory is input, so treat it with the same care as any other input.

And forgetting is part of the job. A memory that only grows becomes a new version of the "Context Engineering" problem. After a hundred runs your notes file is too big to load and full of things that are no longer true. Decide in advance how it stays small: load only the newest notes, merge and shorten old ones now and then, or delete notes that are done.

Teacher note (question): In one line: why is forgetting part of memory's job?
Teacher note (hint): What happens to every future run when the file grows?
Teacher note (answer): Everything loaded goes into the context; too much or outdated text makes the agent worse.
