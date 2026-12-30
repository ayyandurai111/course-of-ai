# Lesson 2: The Cost of One-by-One Tool Calls

Goal: See why normal tool calling grows expensive, and compare it with Code Mode.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "Why would the 10th call cost more than the 1st?" Hint: what does the model remember between calls? Answer: any guess is fine.

An agent makes 10 tool calls, and every result is long. Each call worked. Yet the 10th call to the model costs much more than the 1st.

Why do you think that is?

## Concept
Teacher note: Link to their guess. Question: "On the call after page 3, what is sent? A) only page 3 B) only the question C) the question and all three pages D) a summary the model keeps". Hint: the model forgets between calls. Second question if wrong: "Where do earlier results live between calls? A) inside the model B) in the conversation your program sends again C) in the tool D) nowhere" (B). Answer: C.

A model reads **tokens**, small pieces of text. It has no memory between calls, so your program sends the **whole conversation again** every time: the question, every tool call and every result.

With pages of equal size you pay for 1 page, then 2, then 3, and so on. That grows much faster than the number of calls.

## Code
Teacher note: Show the code, not the output. Say the sizes are made up. Question: "The pages add up to 6000 tokens. Will the total sent be near 6000 or much more?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: page 1 is sent again on every later call. Answer: much more, 21700.

The sizes here are made up, to show the pattern: 100 tokens for the question, 1000 for each page of 20 orders.

```python
QUESTION = 100

def normal_total(pages, page_tokens):
    total = 0
    for seen in range(pages + 1):  # one model call after 0, 1, 2 ... pages
        total += QUESTION + seen * page_tokens
    return total

print("6 pages:", normal_total(6, 1000))
```

Expected output:

```text
6 pages: 21700
```

## Break
Teacher note: The learner writes the line. Question: "What is sent in Code Mode: call 1, then call 2?" Hint: call 2 holds the question plus 150 tokens of program and printed line. Answer: return QUESTION + (QUESTION + 150).

Second problem: ask for smaller pages and there are more calls. The same 6000 tokens of orders now cost even more. Code Mode needs only two model calls. Add this below your code and run it:

```python
print("24 small pages:", normal_total(24, 250))

def code_total():
    # call 1: the question
    # call 2: the question, plus 150 tokens of program and printed line
    return 0

print("code mode:", code_total())
```

Expected output:

```text
24 small pages: 77500
code mode: 0
```

Write 1 line in `code_total` that adds up what the two calls send.

## Wrap
Teacher note: Question: "In one line: why does normal tool calling get so expensive with many results?" Hint: what is sent again? Answer: every earlier result is sent again on every call.

Real token counts come from the model service, and a model may take a different path each run. A small job with one call may not gain at all.

In one line, why does normal calling get so expensive here?

Next, in "Write Code, Not Calls": the model writes the loop itself.
