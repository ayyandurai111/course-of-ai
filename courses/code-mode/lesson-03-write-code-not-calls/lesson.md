# Lesson 3: Write Code, Not Calls

Goal: Understand the one tool, execute_code, and what happens when the program fails.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "What else could you hand the coworker? A) the steps one at a time, but faster B) a written script they run themselves C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; B is the idea we build.

You want one answer from a pile of orders. You could tell a coworker every step: open page 1, now page 2, now add this up. That is normal tool calling.

What else could you hand the coworker?

## Concept
Teacher note: Link to their guess. Question: "A program reads 120 orders and prints 3 lines. What does the model see? A) 120 orders B) the 3 printed lines C) the program's variables". Hint: print is the way out. Second question if wrong: "Who decides what gets printed? A) the tool B) the person C) the model, when it writes the program" (C). Answer: B.

In Code Mode the model gets one tool, `execute_code`. The shop tools become plain functions its program can call, and the prompt holds a short manual that lists them.

The model sees only what the program **prints**. So a program can read 120 orders and hand back 3 lines.

    model writes code -> execute_code runs it -> only the printed lines go back

### Go deeper (only if the learner asks)
**What changes.** In normal tool calling each step goes through the model: ask, run, read, ask again. In Code Mode the model writes the steps once, as a program, and the program does the loop, the filtering and the arithmetic.

**What a good manual holds**
- The function names, their arguments and what they return, including field names.
- Which pages or limits exist. Without this the program guesses.
- Which built-ins and methods are allowed, and that imports are not.
- That only printed text comes back, so the program must `print` its result.

**When the program fails.** The model wrote it without running it, so it can be wrong: a bad field name, a method that is not allowed, a missing `print`. Send the error text back as the tool result and let the model write a new program. Keep a limit, such as three tries, and then stop and report.

**Silent mistakes are the harder ones.** A program can run without any error and still be wrong, for example by counting delivered orders as cancelled. Check important results with a known case, or print a small summary too, such as how many rows were counted.

**Print little.** The point is lost if the program prints every row. Ask for the answer only, and trim long output before it goes back, as the sample does with the last 300 characters.

## Code
Teacher note: Show the code, not the output. Question: "How does the model learn that a function called list_orders exists?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: read the `manual` string. Answer: from the manual in the system message; it cannot see your Python file.

A real model writes the program. It runs through `execute_code`, in a small sandbox apart from your program. **Never run a model's code with a plain `exec` in your own program.** (Here the program is passed to `execute_code` directly; in a full agent it arrives as the argument of an `execute_code` tool call.)

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import json, os, re, subprocess, sys
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def chat(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

ORDERS = [
    {"customer": "Asha", "status": "cancelled", "total": 40},
    {"customer": "Ben", "status": "delivered", "total": 90},
    {"customer": "Chen", "status": "cancelled", "total": 70},
    {"customer": "Asha", "status": "cancelled", "total": 50},
]

GUARD = """
import ast, json, sys
job = json.load(sys.stdin)
def list_orders(page):
    return job["orders"][(page - 1) * 2 : page * 2]
try:
    tree = ast.parse(job["code"])
    for n in ast.walk(tree):
        if (isinstance(n, (ast.Import, ast.ImportFrom, ast.ClassDef, ast.Match))
                or isinstance(n, ast.Name) and n.id.startswith("_")
                or isinstance(n, ast.Attribute) and n.attr not in ("get", "items")):
            raise ValueError("refused " + type(n).__name__)
    safe = {f.__name__: f for f in (print, range, len, sum, max, min, dict)}
    exec(compile(tree, "model", "exec"), {"__builtins__": safe, "list_orders": list_orders})
except Exception as e:
    print("Error:", type(e).__name__, e)
"""

def execute_code(program):
    keep = {k: os.environ[k] for k in ["SYSTEMROOT"] if k in os.environ}
    done = subprocess.run([sys.executable, "-I", "-c", GUARD], timeout=5, env=keep,
                          input=json.dumps({"code": program, "orders": ORDERS}),
                          capture_output=True, text=True)
    return done.stdout.strip()[-300:]

manual = ("Write only Python code. list_orders(page) returns a list of dicts with "
          "customer, status, total. Pages 1 and 2. Use only print, range, len, sum, "
          "max, min, dict, .get and .items. No imports.")
task = "Which customer cancelled the most money? Print the name and the amount."
reply = chat([{"role": "system", "content": manual}, {"role": "user", "content": task}])
program = re.sub(r"```\w*", "", reply.content).strip()
print(program)
print("the model reads back:", execute_code(program))
```

How to read it:

- `manual` lists the one function the program may call, and what it returns.
- `GUARD` checks the model's code and runs it with very few names; any error is printed as text.
- `execute_code` starts that in a separate process with no API key, and returns only what was printed.
- The last lines ask for the program, show it, and run it.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
spent = {}
for page in (1, 2):
    for o in list_orders(page):
        if o["status"] == "cancelled":
            spent[o["customer"]] = spent.get(o["customer"], 0) + o["total"]
best = max(spent, key=spent.get)
print(best, spent[best])
the model reads back: Asha 90
```

## Wrap
Teacher note: Question: "In your own words: why let the model write a program instead of asking for one tool call at a time?" Hint: Where does the loop over the data happen? Answer: The program does the loop and the filtering, so the model does not have to read every result.

The model writes the program, and your sandbox runs it.

In your own words, why let the model write a program instead of asking for one tool call at a time?

Next, in "A Safe Room for Code": what if the model writes code that reads your secret key?
