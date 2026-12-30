# Lesson 6: Find Tools and Trim Results

Goal: Look tools up when needed, and keep big results small.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "How would you send less?" Hint: how do you find one book in a library? Answer: any guess near looking things up is on track.

An agent has 50 tools. A user asks about one order. In normal tool calling, all 50 descriptions are sent with every call, though the job needs very few.

How would you send less?

## Concept
Teacher note: Link to their guess. Question: "When is looking tools up a waste? A) with fifty tools B) with a few tools C) with long descriptions D) never". Hint: compare the extra step with what it saves. Second question if wrong: "What does search_tools give back? A) every manual B) a short list of matching tools C) the answer D) the source code" (B). Answer: B.

In Code Mode the prompt can hold just the tool **names** and two helpers: `search_tools` and `describe_tool`. The program looks up what it needs.

There is a price: at least one extra step. It pays when the list of tools is long.

## Code
Teacher note: Show the code, not the output. Question: "What will search_tools find for stock?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: it looks in names and descriptions. Answer: only get_stock, and the names are far shorter than the full list.

Here are 50 pretend tools.

```python
TOOLS = {f"tool_{i}": "Does one job for the shop." for i in range(48)}
TOOLS["get_order"] = "Get one order by its id."
TOOLS["get_stock"] = "How many units of a product are in stock."

full = "\n".join(f"{name}: {text}" for name, text in TOOLS.items())
names = " ".join(TOOLS)

def search_tools(word):
    return [n for n, text in TOOLS.items() if word in n or word in text]

print("full list:", len(full), "names only:", len(names))
print(search_tools("stock"))
```

Expected output:

```text
full list: 1806 names only: 393
['get_stock']
```

## Break
Teacher note: The learner writes the trim. Question: "What should the model see instead of 3000 rows?" Hint: how many there are, and a few examples. Answer: return [f"{len(rows)} orders"] + rows[:3].

Second problem: a tool returns 3000 rows, and printing all of them is easy. Add this below your code and run it:

```python
rows = [f"order {5000 + i}" for i in range(3000)]

def report(rows):
    return rows  # everything returned here is printed to the model

print(len(report(rows)), "lines reach the model")
```

Expected output:

```text
3000 lines reach the model
```

Write 1 to 3 lines so `report` gives the count and the first 3 rows: 4 lines in all.

## Wrap
Teacher note: Question: "In one line: what rule fixes both problems?" Hint: tools and results alike. Answer: the model should see only what it needs.

A good sandbox also cuts very long output, in case the program forgets.

In one line, what rule fixes both problems?

Next, in "Approvals and Attacks": a note in the data gives your agent orders.
