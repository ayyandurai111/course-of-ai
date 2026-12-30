# Lesson 5: Tools as a Typed API

Goal: Write each tool once and make the model's manual from it.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "How would you stop the three copies drifting apart?" Hint: which copy does Python really run? Answer: any guess near "make the others from the function" is on track.

A developer writes a tool function, then a schema for normal tool calling, then a manual line for Code Mode. A month later the function needs a new argument. The manual is not updated, and the model writes code the old way.

How would you stop the copies drifting apart?

## Concept
Teacher note: Link to their guess. Question: "What should you write by hand? A) the function, schema and manual B) only the manual C) the function, with types and a docstring D) only the schema". Hint: the rest can be made from it. Second question if wrong: "What does the model read in Code Mode to learn a tool? A) its source file B) the stub C) your notes D) nothing" (B). Answer: C.

A Python function already has a name, arguments, types and a docstring. From these one place can make both:

- the **schema**, used by normal tool calling,
- the **stub**, a short signature the model reads in Code Mode.

Tools from an MCP server can be wrapped as functions in the same way.

## Code
Teacher note: Show the code, not the output. Question: "Which is shorter, the stub or the schema?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: count the brackets and keys in the schema. Answer: the stub. The schema here is simplified: it assumes every argument is a whole number.

Both forms come from one function.

```python
import inspect, json

def get_customer(customer_id: int) -> dict:
    """Get one customer by id."""

def stub(fn):
    return f"def {fn.__name__}{inspect.signature(fn)}: {fn.__doc__}"

def schema(fn):
    names = list(inspect.signature(fn).parameters)
    return json.dumps({"type": "function", "function": {
        "name": fn.__name__, "description": fn.__doc__,
        "parameters": {"type": "object", "required": names,
                       "properties": {n: {"type": "integer"} for n in names}}}})

print(stub(get_customer))
print("stub:", len(stub(get_customer)), "schema:", len(schema(get_customer)))
```

Expected output:

```text
def get_customer(customer_id: int) -> dict: Get one customer by id.
stub: 67 schema: 215
```

## Break
Teacher note: The learner rewrites the two lines. Question: "What will you change so a model knows what to pass and what it gets?" Hint: the name of the argument, its type, and what the docstring says. Answer: def get_stock(product_id: int) -> dict: with the docstring How many units of one product are in stock.

Second problem: the stub is only as good as the function. Add this below your code and run it:

```python
def get_stock(product):
    """Gets data."""

print(stub(get_stock))
```

Expected output:

```text
def get_stock(product): Gets data.
```

Rewrite the 2 lines of the function so the stub says what to pass, what comes back and what the tool does.

## Wrap
Teacher note: Question: "In one line: why do type hints and docstrings matter here?" Hint: what is all the model can read about the tool? Answer: they are the manual the model reads.

One description, two outputs, and nothing to keep in step by hand.

In one line, why do type hints and docstrings matter?

Next, in "Find Tools and Trim Results": fifty tools, and you only need two.
