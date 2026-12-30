# Lesson 2: What Is a Harness?

Goal: See that an AI agent is a model plus everything built around it, and feel that idea by doing the harness's job.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

Two AI assistants use the same model. You ask both to fix the failing tests in your project. The first says the bug is in `utils.py`, in a function called `parse_date`, and gives a neat fix. But your project has no `utils.py`. The second lists your files, reads the error, changes one line, runs the tests, and tells you they pass.

Teacher note (question): Same model, same words in. What would you give the first assistant so it stops inventing files?
Teacher note (hint): What did the second one look at before it answered?
Teacher note (answer): Your real files: something has to look at them and put them in front of the model.

## Concept

A language model reads text and writes text. That is all it does. It has no memory between calls. It cannot see your files. It cannot run anything. It can ask for an action, such as "read this file", but something else has to do the action.

That "something else" is the harness. **Agent = model + harness**

The model thinks. The harness does everything else, and in a real agent most of the code is harness code. A harness has six parts.

### Go deeper (only if the learner asks)
**Agent = model + harness**

The model thinks.

1. The agent loop keeps calling the model until the job is done.
2. Tools are the actions the model may ask for.
3. Context is what the model sees on each call. Someone must choose it.
4. Memory is what survives between calls and between sessions.
5. Rules and safety say what the agent may do, and where.
6. Testing tells you if the agent works, and why it fails when it does not.

Teacher note (question): When an agent says "I read main.py", who really opened the file? A) The model B) The operating system on its own C) The harness, the program around the model D) Nobody, models can see files
Teacher note (hint): The model can only ask. Then ask instead: "If you paste a file into a chat, who opened it?"
Teacher note (answer): C. The harness opened it; the model only asked.

## Code

The fake model can only use what is in the prompt it receives.

```python
def fake_model(prompt):
    if "Files:" not in prompt:
        return "I think there are 12 Python files."
    count = prompt.count(".py")
    return f"There are {count} Python files."

question = "How many Python files are there?"
listing = ["helpers.py", "inventory.py", "main.py", "notes.md"]

print(fake_model(question))
print(fake_model(question + " Files: " + ", ".join(listing)))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
I think there are 12 Python files.
There are 3 Python files.
```

Teacher note (question): What will the first and the second answer say?
Teacher note (hint): What does the model know in the first call?
Teacher note (answer): First a guess (12), then 3.

## Break

You were the harness: you pasted the list in. But the harness also chooses what to show. This one shows everything on the disk, including the agent's own code, so the answer is wrong again.

The model did not become smarter between the two calls. You changed one thing: you showed it your files. The harness does it automatically, many times, without you watching.

```python
def fake_model(prompt):
    return f"There are {prompt.count('.py')} Python files."

disk = ["workspace/helpers.py", "workspace/main.py",
        "workspace/inventory.py", "harness/loop.py", "harness/llm.py"]

def files_to_show():
    return disk

print(fake_model("Files: " + ", ".join(files_to_show())))
```

Output of the broken code:

```text
There are 5 Python files.
```

Teacher note (question): The question is about the workspace folder only. Change 1 to 3 lines in files_to_show.
Teacher note (hint): Each path starts with its folder name.
Teacher note (answer): Return only the paths that start with "workspace/".

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-    return disk
+    return [f for f in disk if f.startswith("workspace/")]
```

Teacher note (output after the fix):
```text
There are 3 Python files.
```

## Wrap

The model is one part of an agent, and often not the biggest part. The harness decides what it sees, what it can do, and when it stops. Next, in "The Agent Loop", you stop doing it by hand: a program asks the model, runs the action, shows the result, and repeats.

### Go deeper (only if the learner asks)
The same model can give very different results in different harnesses. A coding agent needs file tools and strict rules about what it may delete. A browser agent needs a way to turn a messy page into text, and protection from bad content on the web. A chat assistant that lasts for weeks needs memory. You may never train a model, but you can build a good harness, and that is where much of the real work with agents happens today.

A note on names. You will see "prompt engineering", "context engineering" and "harness engineering". They fit inside each other. The prompt is the instruction. The context is everything the model sees. The harness is the whole system. In this course, "harness" always means the whole system around the model.

Do not build a harness by default. Every tool and loop is code you must write, test and keep working, and an agent can call the model many times for one task, which costs time and money. An agent that can act can also act wrongly: a model that can delete files can delete the wrong file. For many jobs, such as summarizing, translating or sorting messages, one good model call is enough. Start simple, and add a part only when a real failure shows you need it.

Teacher note (question): In one line: why did the same model give a better answer the second time?
Teacher note (hint): Did the model change, or what you sent it?
Teacher note (answer): It did not get smarter; the harness showed it the right information.
