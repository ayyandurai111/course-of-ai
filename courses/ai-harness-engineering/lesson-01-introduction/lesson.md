# Lesson 1: Introduction

Goal: Know what an agent is and feel why it needs limits.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A developer asks an assistant: "Tidy my Downloads folder." The assistant writes a beautiful plan. But it cannot see the folder, so the plan is only words.

Teacher note (question): If you were building the assistant, what would you add so it could really tidy the folder?
Teacher note (hint): Think about what a person does with the folder that a chat cannot.
Teacher note (answer): Something around the model that can act for it: look into the folder and move files.

## Concept

Give an assistant the same model and request, but a harness. This one can open the folder and move files.

A model reads text and writes text. An agent is a model that can also act: read a file, run a command, call a tool. It does this in a loop until the job is done. Everything built around the model to make that work is called the **harness**.

**Agent = model + harness**

The model thinks. The harness lets it act, remember, and stay safe. In this course, we study the harness.

### Go deeper (only if the learner asks)
Today many products are agents: coding helpers, support agents, research helpers, assistants that run in the background. Almost everyone can use the same strong models. What separates a toy from a real product is the harness around the model.

Now the honest part. A basic agent can be built in an afternoon. In real use it loops forever, picks the wrong tool, forgets things, costs too much, or does something it should never do. The rare skill is building an agent that is reliable, safe and tested. That is what this course teaches.

This course is for developers, and for anyone who has a job they wish an AI agent could do for them.

Teacher note (question): A model answers "move report.pdf to Documents". What really moves the file? A) The model B) The harness, the program around the model C) The chat window D) The file itself
Teacher note (hint): The model only writes text. Then ask instead: "Who can touch your disk: a sentence, or a program?"
Teacher note (answer): B. The model only writes the request; the harness does the action.

## Code

Here the "model" is a fake one that always gives the same reply, so no API key is needed.

```python
files = ["report.pdf", "taxes/2025.pdf", "setup.exe"]

def fake_model(goal):
    return "delete setup.exe"          # a model only writes text

reply = fake_model("Tidy my Downloads folder")
print("model says:", reply)
print("files:", len(files))

action, name = reply.split(" ", 1)     # the harness reads the text...
if action == "delete":
    files.remove(name)                 # ...and really does it
print("files:", len(files))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
model says: delete setup.exe
files: 3
files: 2
```

Teacher note (question): What do you think the three printed lines will be?
Teacher note (hint): Look at which line actually changes the list.
Teacher note (answer): The model's reply, then 3 files, then 2 files.

## Break

Now the assistant can act. It is fast and very sure of itself, and today it decides to clean up more: it deletes a folder of tax papers, because nobody told it to stop and ask first.

Same model, two different problems. The first can do nothing. The second can do too much.

```python
files = ["report.pdf", "taxes", "setup.exe"]

def fake_model(goal):
    return ["setup.exe", "taxes"]      # what it wants to delete

def ask_person(name):
    print("ask: delete", name, "?")
    return name != "taxes"             # you say no to the tax folder

for name in fake_model("Tidy my Downloads folder"):
    files.remove(name)
    print("deleted", name)
print("left:", files)
```

Output of the broken code:

```text
deleted setup.exe
deleted taxes
left: ['report.pdf']
```

Teacher note (question): The function ask_person is there but unused. Change 1 to 3 lines so nothing is deleted without a yes.
Teacher note (hint): Where is the last moment before the file is gone?
Teacher note (answer): Call ask_person(name) before removing, and remove only when it returns True.

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-    files.remove(name)
-    print("deleted", name)
+    if ask_person(name):
+        files.remove(name)
+        print("deleted", name)
```

Teacher note (output after the fix):
```text
ask: delete setup.exe ?
deleted setup.exe
ask: delete taxes ?
left: ['report.pdf', 'taxes']
```

## Wrap

Same model, two different problems: the first assistant could do nothing, the second could do too much. Next, in "What Is a Harness?", you will see that an AI agent is a model plus everything built around it, by doing the harness's job yourself.

Teacher note (question): In one line: why does the check belong in the harness and not only in the model's head?
Teacher note (hint): Which of the two can actually stop the delete?
Teacher note (answer): Because the harness is what performs the action, so it can refuse; the model only asks.
