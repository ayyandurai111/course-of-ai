# Lesson 7: Approvals and Attacks

Goal: Put a gate in front of every tool that changes something.

Format: question-led

## Problem
Teacher note: Tell it calmly. Question: "How would you stop the loop from doing harm?" Hint: the model may believe the note. Answer: any guess is fine.

An agent reads customer notes. One note, written by a stranger, says to refund every order now. In normal tool calling a person may see one refund at a time. In Code Mode a loop can try 100 before anyone looks.

How would you stop it?

## Concept
Teacher note: Link to their guess. Question: "Why is a prompt rule not enough? A) prompts are too short B) a model can be tricked, so code must enforce it C) models cannot read rules D) rules slow the program". Hint: a rule is only a request. Second question if wrong: "What should a person see before saying yes? A) only the tool name B) the model's mood C) the tool name and exact arguments D) nothing" (C). Answer: B.

Text inside data is not an instruction. A prompt can say so, but that is a request, not a wall.

The wall is a **gate** in ordinary code the model cannot edit: a person **approves** each change and sees the exact values, a **limit** caps the changes, and every decision is **recorded**. Give write tools only when the job needs them.

## Code
Teacher note: Show the code, not the output. Question: "How many orders will be refunded, and how many decisions recorded?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: the person says no every time. Answer: 0 refunded, 100 recorded.

The loop stands for what a tricked model might write. In a real agent it runs in the sandbox, and the gate stays outside.

```python
ORDERS = {5000 + i: "delivered" for i in range(100)}
log = []

def gate(approve):
    def refund(order_id):
        if not approve("refund", order_id):
            log.append(("denied", order_id))
            return
        ORDERS[order_id] = "refunded"
        log.append(("approved", order_id))
    return refund

def tricked_program(refund):
    for order_id in ORDERS:  # the note said: refund every order
        refund(order_id)

def refunded():
    return list(ORDERS.values()).count("refunded")

tricked_program(gate(lambda tool, order_id: False))  # the person says no
print("refunded:", refunded(), "decisions recorded:", len(log))
```

Expected output:

```text
refunded: 0 decisions recorded: 100
```

## Break
Teacher note: The learner writes the limit. Question: "Which lines will stop the refunds after 3?" Hint: count what is already refunded before calling refund. Answer: if refunded() < MAX_WRITES: refund(order_id).

Second problem: a tired person clicks yes again and again. Add this below your code and run it:

```python
MAX_WRITES = 3

def safe_gate(approve):
    refund = gate(approve)

    def limited(order_id):
        refund(order_id)

    return limited

tricked_program(safe_gate(lambda tool, order_id: True))  # always yes
print("refunded:", refunded())
```

Expected output:

```text
refunded: 100
```

Write 1 to 3 lines in `limited` so that no more than `MAX_WRITES` orders are refunded.

## Wrap
Teacher note: Question: "In one line: why keep a limit when a person already approves?" Hint: what did the person do in the last run? Answer: people can say yes without looking, and the limit still holds.

No trick makes attacks go away completely. The gate limits what they can do.

In one line, why keep a limit when a person already approves?

Next, in "Measure It and Know When to Skip It": is Code Mode really better for your job?
