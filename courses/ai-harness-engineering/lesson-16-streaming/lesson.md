# Lesson 16: Streaming: Show Progress While It Works

Goal: Show the agent's answer while it is written, and put split-up tool calls back together.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A person asks an agent a question and the screen stays empty. After 10 seconds they wonder if it crashed. After 25 seconds they press refresh, and the work is lost. The agent was fine. It was only quiet.

Teacher note (question): What would you change so the person does not give up?
Teacher note (hint): The full answer takes the same time. What could they see before it is finished?
Teacher note (answer): Show the answer piece by piece as it arrives.

## Concept

With **streaming**, the model sends its answer in small pieces while it writes, and your program prints each piece at once. The full answer takes the same time, but the first words come early. Streaming changes how waiting feels. It does not change how long the work takes.

The full answer takes the same time. But the first word comes after a second, not after twenty-five.

### Go deeper (only if the learner asks)
Stream when a person is watching. Do not stream helper agents, background workers or evaluation runs, because nobody reads that output and it only makes the logs messy.

Teacher note (question): What does streaming change? A) The total time gets much shorter B) The model becomes smarter C) Tool calls are no longer needed D) The person sees progress sooner
Teacher note (hint): The work is the same. Then ask instead: "Does printing word by word make the model write faster?"
Teacher note (answer): D. Progress is visible sooner.

## Code

The list stands for chunks arriving from a model.

```python
chunks = ["The folder ", "has three ", "Python files."]

answer = ""
for piece in chunks:
    answer += piece
    print("screen:", answer)
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
screen: The folder 
screen: The folder has three 
screen: The folder has three Python files.
```

Teacher note (question): How many lines are printed, and what does the first one say?
Teacher note (hint): The print is inside the loop.
Teacher note (answer): Three lines; the first is "screen: The folder ".

## Break

Second problem: tool calls also arrive in pieces. The arguments come a few characters at a time, and this code runs the tool on the first fragment.

You must not run the tool until all the pieces are here, so the code collects them first.

```python
import json

chunks = ['{"pa', 'th": ', '"."}']

args = ""
for piece in chunks:
    args += piece
    try:
        print("run list_files", json.loads(args))
        break
    except ValueError:
        print("crash: bad JSON:", args)
        break
```

Output of the broken code:

```text
crash: bad JSON: {"pa
```

Teacher note (question): Change 1 to 3 lines so the tool runs only when all pieces are here.
Teacher note (hint): When is the JSON complete: inside the loop, or after it?
Teacher note (answer): Only collect inside the loop; parse and run after the loop.

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-    try:
-        print("run list_files", json.loads(args))
-        break
-    except ValueError:
-        print("crash: bad JSON:", args)
-        break
+print("run list_files", json.loads(args))
```

Teacher note (output after the fix):
```text
run list_files {'path': '.'}
```

## Wrap

Stream when a person is watching; keep it off for jobs that run alone. Next, "Production, Deployment, and the Future": running the agent for other people, without you watching.

### Go deeper (only if the learner asks)
A normal call returns one finished answer. A streamed call returns many small chunks. Most chunks carry a few words. But tool calls also arrive in pieces: first the id and the tool name, then the arguments a few characters at a time (`{"pa`, then `th": "."}`).

**Streaming changes how waiting feels. It does not change how long the work takes.**

Teacher note (question): In one line: why must the code collect all pieces before running a tool?
Teacher note (hint): What is one fragment on its own?
Teacher note (answer): A fragment is not valid JSON; the call is only complete when every piece has arrived.
