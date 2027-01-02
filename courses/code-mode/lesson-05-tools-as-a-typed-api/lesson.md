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

### How to build it: read the function
To make both forms, your program reads the function itself. Take `get_customer` one step at a time:

1. `get_customer.__name__` is `"get_customer"`.
2. `get_customer.__doc__` is the docstring, or `None` if you wrote none.
3. `inspect.signature(get_customer)` prints as `(customer_id: int) -> dict`.
4. Its `.parameters` holds each input in order. `p.annotation` is the type hint and `p.default` the default value; both equal `p.empty` when missing.

The **stub** puts 1, 3 and 2 into one line. The **schema** puts 1 and 2 under `name` and `description`, and the inputs under `properties` and `required`. Neither one runs the function.

This version also handles other types and optional inputs:

    TYPES = {int: "integer", str: "string", bool: "boolean", float: "number"}
    def schema(fn):
        props, required = {}, []
        for name, p in inspect.signature(fn).parameters.items():
            props[name] = {"type": TYPES[p.annotation]}
            if p.default is p.empty:
                required.append(name)
        return {"type": "function", "function": {
            "name": fn.__name__, "description": inspect.getdoc(fn) or "",
            "parameters": {"type": "object", "properties": props,
                           "required": required}}}

A missing or unlisted type raises `KeyError`, so you find it at once.

With several tools, keep them in a dictionary by name. Build the manual from it and look requests up in it:

    TOOLS = {f.__name__: f for f in [get_customer]}
    manual = "\n".join(stub(f) for f in TOOLS.values())

    fn = TOOLS.get(call.function.name)
    try:
        args = json.loads(call.function.arguments)
        result = fn(**args) if fn else "Unknown tool"
    except (ValueError, TypeError) as e:
        result = "Error: " + str(e)

To run code written from a stub, offer the function through the sandbox, as `get_stock` was in the last lesson: `{"get_customer": get_customer}`.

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

### More, only if the learner asks
**Wrapping MCP tools.** MCP is a standard way for a server to offer tools. With version 2 of the official Python package (`pip install mcp`), the server already gives you the name, description and input schema:

    from mcp import Client

    async def load(url):
        async with Client(url) as client:
            found = (await client.list_tools()).tools
        return [{"type": "function", "function": {
            "name": t.name, "description": t.description or "",
            "parameters": t.input_schema}} for t in found]

To run one, call it through the same kind of client:

    async def run(url, name, args):
        async with Client(url) as client:
            r = await client.call_tool(name, args)
        text = " ".join(b.text for b in r.content if b.type == "text")
        return "Error: " + text if r.is_error else text

Run these with `asyncio.run(...)`. `url` is your server's address. Version 1 of the package uses different names, so check which one you installed.

## Code
Teacher note: Show the code, not the output. Question: "If you rename the argument of get_customer, how many other places must you edit by hand?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: see what stub and schema read. Answer: none; both are built from the function each time it runs.

One function, two forms, and a real model using each. The schema here is simplified: it assumes every argument is a whole number.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.
In this course, the full steps are under "Setup (once)" in lesson 2, "The Cost of One-by-One Tool Calls".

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
