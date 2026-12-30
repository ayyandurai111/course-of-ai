# Lesson 1: Introduction

Goal: Know what Code Mode is, by comparing it with normal tool calling.

Format: question-led

## Problem
Teacher note: Tell the story briefly. Show no solution. Question: "What would you do instead of reading every page?" Hint: what would you write if this were a spreadsheet or a file? Answer: any guess is fine; link to it next.

A shop agent is asked: "How much money is in cancelled orders?" It asks for page 1 of the orders, then page 2, and so on to page 6. Every order on every page stays in the conversation, and the model must read it all again.

What would you do instead?

## Concept
Teacher note: Link to their guess. Question: "In Code Mode, what goes back to the model? A) every page the program read B) only what the program prints C) the whole program memory D) nothing at all". Hint: the program can read much more than it shows. Second question if wrong: "Who does the looping in Code Mode? A) the model in its head B) the person C) the program D) the tool" (C). Answer: B.

In **normal tool calling**, the model asks for one tool at a time and every result comes back to it.

In **Code Mode**, the tools are functions, and the model writes a short program that calls them. The program runs in a safe place called a **sandbox**. Only what it prints goes back to the model.

## Code
Teacher note: Show the code, not the output. Question: "What will the two lines show?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: what does each way hand to the model? Answer: 120 orders, then the number 720.

Compare both ways on 120 pretend orders. The program is written here by hand to stand for what a model would write.

```python
orders = [{"status": "cancelled" if i % 5 == 0 else "delivered", "total": 30}
          for i in range(120)]

def list_orders(page):
    return orders[(page - 1) * 20 : page * 20]

conversation = []
for page in range(1, 7):
    conversation += list_orders(page)
print("normal: orders the model reads:", len(conversation))

total = sum(o["total"] for p in range(1, 7) for o in list_orders(p)
            if o["status"] == "cancelled")
print("code mode: the model reads one number:", total)
```

Expected output:

```text
normal: orders the model reads: 120
code mode: the model reads one number: 720
```

## Break
Teacher note: The learner writes the line; you do not. Question: "Which line will you change so the model reads one line?" Hint: the model needs the total, not the orders. Answer: return [sum(o["total"] for o in found if o["status"] == "cancelled")].

Code Mode only helps if the program is careful. A careless program hands every order back, and you have the same problem again. Add this below your code and run it:

```python
def program():
    found = [o for p in range(1, 7) for o in list_orders(p)]
    return found  # the model reads every item returned here

print("lines the model reads:", len(program()))
```

Expected output:

```text
lines the model reads: 120
```

Fix it by rewriting 1 to 3 lines so the program hands back only the total, and the number is 1.

## Wrap
Teacher note: Question: "In one line: why can Code Mode be cheaper than normal tool calling?" Hint: where did the 120 orders stay? Answer: the big results stay in the program, and the model reads only the short output.

Same data, same question. The difference is where the work happens.

In one line, why can Code Mode be cheaper?

Next, in "The Cost of One-by-One Tool Calls": why the 10th call costs more than the 1st.
