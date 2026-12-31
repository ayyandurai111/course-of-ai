# Lesson 5: Tools as a Typed API

Goal: Write each tool once and make the model's manual from it.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "How would you stop the three copies drifting apart? A) remember to edit all three every time B) write one and have the program make the others from it C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; B is the idea we build.

A developer writes a tool function, then a schema for normal tool calling, then a manual line for Code Mode. A month later the function needs a new argument. The manual is not updated, and the model writes code the old way.

How would you stop the copies drifting apart?

## Concept
Teacher note: Link to their guess. Question: "What should you write by hand? A) the function, the schema and the manual B) only the manual C) the function, with types and a docstring". Hint: the rest can be made from it. Second question if wrong: "What does the model read in Code Mode to learn a tool? A) its source file B) the stub C) your notes" (B). Answer: C.

A Python function already has a name, arguments, types and a docstring. From these one place can make both:

- the **schema**, used by normal tool calling,
- the **stub**, a short signature the model reads in Code Mode.

For example, from one function `get_customer`:

    function -> schema (a JSON description, for tool calls)
             -> stub   (one line, for code the model writes)

Tools from an MCP server can be wrapped as functions in the same way.

### Go deeper (only if the learner asks)
**One source of truth.** If you write the schema and the manual by hand, they drift apart when the function changes. Building both from the function keeps them equal.

**Make the function describe itself**
- A clear name that says the action: `get_customer`, not `handle`.
- Argument names with types.
- A docstring that says what it returns, its units and when to use it. For example: returns an empty dict when no customer exists.

**Stub or schema.** A stub is a short line in a language models know well, so it usually takes fewer characters than the JSON schema, as the sample prints. The schema is structured, so the provider can return arguments in a fixed shape.

**Check arguments anyway.** Type hints do not stop wrong values at run time. Your tool should check that an id is a whole number in a valid range, and return a clear error that the model or program can act on.

**Return shapes matter in Code Mode.** The program reads fields by name. Say in the docstring which keys come back, and keep them stable.

**Limits of the sample.** `schema` marks every argument as an integer. A real version maps each type: `str` to string, `bool` to boolean, lists to arrays, and it handles optional arguments.

## Code
Teacher note: Show the code, not the output. Question: "If you rename the argument of get_customer, how many other places must you edit by hand?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: see what stub and schema read. Answer: none; both are built from the function each time it runs.

One function, two forms, and a real model using each. The schema here is simplified: it assumes every argument is a whole number.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import inspect, json, os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def chat(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

def get_customer(customer_id: int) -> dict:
    """Get one customer by id."""
    return {"id": customer_id, "name": "Asha"}

def stub(fn):
    return f"def {fn.__name__}{inspect.signature(fn)}: {fn.__doc__}"

def schema(fn):
    names = list(inspect.signature(fn).parameters)
    return {"type": "function", "function": {
        "name": fn.__name__, "description": fn.__doc__,
        "parameters": {"type": "object", "required": names,
                       "properties": {n: {"type": "integer"} for n in names}}}}

print(stub(get_customer))
print("stub:", len(stub(get_customer)), "schema:", len(json.dumps(schema(get_customer))))

# normal tool calling: the model gets the schema
question = {"role": "user", "content": "Who is customer 7?"}
msg = chat([question], tools=[schema(get_customer)])
for call in msg.tool_calls or []:
    args = json.loads(call.function.arguments)
    print("tool call:", call.function.name, args, "->", get_customer(**args))

# Code Mode: the model reads the stub and writes code (shown here, not run)
ask = "Write one line of Python that prints customer 7. Code only. You have:\n"
print("code:", chat([{"role": "user", "content": ask + stub(get_customer)}]).content)
```

How to read it:

- `inspect.signature` reads the argument names and types from the function itself.
- `stub` makes the one-line manual; `schema` makes the JSON that the `tools` setting needs.
- In the first request the model answers with a tool call, and your program runs the function.
- In the second the model only reads the stub and writes a line of code; running it needs the sandbox from the last lesson.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
def get_customer(customer_id: int) -> dict: Get one customer by id.
stub: 67 schema: 215
tool call: get_customer {'customer_id': 7} -> {'id': 7, 'name': 'Asha'}
code: print(get_customer(7))
```

## Wrap
Teacher note: Question: "In your own words: why do type hints and docstrings matter here?" Hint: what is all the model can read about the tool? Answer: they are the manual the model reads.

One description, two outputs, and nothing to keep in step by hand.

In your own words, why do type hints and docstrings matter?

Next, in "Find Tools and Trim Results": fifty tools, and you only need two.
