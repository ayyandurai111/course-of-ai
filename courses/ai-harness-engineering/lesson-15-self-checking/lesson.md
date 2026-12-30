# Lesson 15: Self-Checking: Look Before You Hand Over

Goal: Make your agent check its answer against what it really saw, and fix it before the person reads it.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

An agent answers: "The retry limit is set in settings.py, line 12." Short and calm. The person opens the folder and there is no settings.py. The agent never opened that file. It guessed, and it sounded sure.

Teacher note (question): How would you catch this before the person sees it?
Teacher note (hint): Asking "are you sure?" usually gets a yes. What could you check outside the model?
Teacher note (answer): Use plain code: compare the file names in the answer with the files the agent really saw.

## Concept

It names a file and a line, but the agent never opened that file.

A model that wrote an answer is a poor judge of that answer. A good check looks at something outside the model. Check with the cheapest tool that can really find the mistake: first plain code, then a second model call, then a person.

### Go deeper (only if the learner asks)
**1. Plain code.** Does the file exist? Do the tests pass? Is the JSON valid? These checks are cheap, fast and certain. Use them first.

**2. A second model call.** A checker with a fresh context reads the answer and the evidence and says if the answer is supported. It can catch more, but it costs money and it can also be wrong. ("Evaluation, Observability, and Debugging" showed how judges can fail.)

**3. A person.** The slowest and the most trusted. Use it for risky actions.

**Check with the cheapest tool that can really find the mistake.**

Teacher note (question): What is the best first check for a file name in an answer? A) Plain code: was this name seen in a tool result? B) Ask the model "are you sure?" C) Make the answer shorter D) Ask a person to read every answer
Teacher note (hint): Which is cheap and certain? Then ask instead: "Do you need a model to tell whether a name is in a list?"
Teacher note (answer): A. Plain code is cheap, fast and certain for this.

## Code

The check collects file names from the answer.

```python
import re

seen = ["helpers.py", "inventory.py", "main.py"]

def check(answer):
    names = re.findall(r"\w+\.py", answer)
    return [n for n in names if n not in seen]

print(check("Stock is kept in inventory.py."))
print(check("The retry limit is in settings.py."))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
[]
['settings.py']
```

Teacher note (question): What two lists are printed?
Teacher note (hint): The function returns the names that were NOT seen.
Teacher note (answer): [] and then ['settings.py'].

## Break

Second problem: the agent is sent back to fix its answer, but this model keeps inventing. Without a limit it can argue forever (the 100 only protects your computer).

When a check fails, the problems are sent back as a new message, and the loop runs again. After two fixes the answer is handed over as it is, so the agent cannot loop forever.

```python
def fake_model():
    return "See settings.py."

def check(answer):
    return "settings.py" in answer      # True means a problem

MAX_FIXES = 2
fixes = 0
answer = fake_model()
while check(answer) and fixes < 100:
    fixes += 1
    answer = fake_model()
print("fixes:", fixes)
```

Output of the broken code:

```text
fixes: 100
```

Teacher note (question): Change 1 line so the agent is sent back at most MAX_FIXES times.
Teacher note (hint): The limit already has a name in the code.
Teacher note (answer): while check(answer) and fixes < MAX_FIXES:

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-while check(answer) and fixes < 100:
+while check(answer) and fixes < MAX_FIXES:
```

Teacher note (output after the fix):
```text
fixes: 2
```

## Wrap

A check is only as good as what it checks: this one finds invented file names, not a wrong claim about a real file. Next, "Streaming": what the person sees while the agent works.

### Go deeper (only if the learner asks)
When a check fails, the agent should not just give up. Send the answer back with the exact problem, and let it fix the answer. But set a limit. An agent that is sent back without a limit can argue forever.

Teacher note (question): In one line: why check against tool results instead of asking the model?
Teacher note (hint): Where did the wrong answer come from?
Teacher note (answer): The model that guessed will likely confirm its guess; the tool results are outside evidence.
