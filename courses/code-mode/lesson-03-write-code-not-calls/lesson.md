# Lesson 3: Write Code, Not Calls

Goal: Understand the one tool, execute_code, and what happens when the program fails.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "What else could you hand the coworker?" Hint: think of a list of things they are allowed to use. Answer: any guess near "let them write a script" is on track.

You want one answer from a pile of orders. You could tell a coworker every step: open page 1, now page 2, now add this up. That is normal tool calling.

What else could you hand the coworker?

## Concept
Teacher note: Link to their guess. Question: "A program reads 120 orders and prints 3 lines. What does the model see? A) 120 orders B) the 3 printed lines C) the program's variables D) one order per call". Hint: print is the way out. Second question if wrong: "Who decides what gets printed? A) the tool B) the person C) the model, when it writes the program D) chance" (C). Answer: B.

In Code Mode the model gets one tool, `execute_code`. The shop tools become plain functions its program can call, and the prompt holds a short manual that lists them.

The model sees only what the program **prints**.

## Code
Teacher note: Show the code, not the output. Question: "What will it print?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: add up only the cancelled orders for each name. Answer: Asha 90, then tool calls: 2. Compare: in normal calling all 4 orders would come back to the model; here it reads one line.

`program()` is written by hand here to stand for what a model would write. It is in your own file, so you trust it. **Never run a real model's code like this.** The next lesson builds the sandbox for it.

```python
ORDERS = [
    {"customer": "Asha", "status": "cancelled", "total": 40},
    {"customer": "Ben", "status": "delivered", "total": 90},
    {"customer": "Chen", "status": "cancelled", "total": 70},
    {"customer": "Asha", "status": "cancelled", "total": 50},
]
calls = 0

def list_orders(page):
    global calls
    calls += 1
    return ORDERS[(page - 1) * 2 : page * 2]

def execute_code(program):
    try:
        program()
    except Exception as error:
        print("Error:", type(error).__name__, error)

def program():
    spent = {}
    for page in (1, 2):
        for o in list_orders(page):
            if o["status"] == "cancelled":
                spent[o["customer"]] = spent.get(o["customer"], 0) + o["total"]
    print(max(spent, key=spent.get), max(spent.values()))

execute_code(program)
print("tool calls:", calls)
```

Expected output:

```text
Asha 90
tool calls: 2
```

## Break
Teacher note: The learner fixes the line. Question: "Read the error. Which line will you change?" Hint: compare the key with the keys in ORDERS. Answer: total += o["total"].

Second problem: models write code that fails. The error goes back as the result, so the model can read it and fix its program. This time you are the model. Add this below your code and run it:

```python
def broken():
    total = 0
    for o in list_orders(1):
        total += o["amount"]
    print("page 1 total:", total)

execute_code(broken)
```

Expected output:

```text
Error: KeyError 'amount'
```

Fix it by changing 1 line.

## Wrap
Teacher note: Question: "In one line: why send the error message back to the model?" Hint: what did you use it for? Answer: it tells the model what is wrong, so it can fix its code and run again.

Ask, run, read the result, repeat: it is the same loop as before, with code in the middle.

In one line, why send errors back to the model?

Next, in "A Safe Room for Code": what if the model writes code that reads your secret key?
