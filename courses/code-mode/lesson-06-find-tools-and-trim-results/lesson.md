# Lesson 6: Find Tools and Trim Results

Goal: Look tools up when needed, and keep big results small.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "How would you send less? A) send all 50 descriptions, but shorter each time B) let the model look up only the tools it needs C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; B is the idea we build.

An agent has 50 tools. A user asks about one order. In normal tool calling, all 50 descriptions are sent with every call, though the job needs very few.

How would you send less?

## Concept
Teacher note: Link to their guess. Question: "When is looking tools up a waste? A) with fifty tools B) with a few tools C) with long descriptions". Hint: compare the extra step with what it saves. Second question if wrong: "What does search_tools give back? A) every manual B) a short list of matching tools C) the answer" (B). Answer: B.

In Code Mode the prompt can hold just the tool **names** and two helpers: `search_tools` and `describe_tool`. The program looks up what it needs.

    names only -> search_tools("stock") -> ['get_stock'] -> describe_tool -> use it

It is like a library: you look in the catalogue, then take one book. There is a price: at least one extra step. It pays when the list of tools is long.

### How to build it: search, describe and trim
The library needs a catalogue and a way to take one book. Both are plain functions over a dictionary of name and description.

**Search** should ignore capital letters, say when nothing matches, and say when it cut the list:

    def find(word):
        word = word.lower()
        hits = [n for n, text in TOOLS.items()
                if word in n.lower() or word in text.lower()]
        if not hits:
            return "No match. Try another word."
        return {"tools": hits[:5], "more": len(hits[5:])}

**Describe** returns one tool's manual. With typed functions, return the `stub` from the last lesson:

    def describe_tool(name):
        return TOOLS.get(name, "No tool called " + name)

For normal tool calls, give each of these a schema, as `lookup` does in the sample. For Code Mode, offer them through the sandbox from lesson 4: `{"search_tools": find, "describe_tool": describe_tool}`. Define them in the guard the way `get_stock` was.

**Trim** a big result before it goes back:

    def trim(rows, fields, limit=5):
        kept = [{f: r[f] for f in fields} for r in rows[:limit]]
        return {"rows": kept, "not_shown": max(len(rows) - limit, 0)}

`trim(orders, ["id", "total"])` keeps two fields of five rows and reports how many are left. A misspelled field raises `KeyError`.

### Go deeper (only if the learner asks)
**Why trim.** Every tool description in the prompt is paid for on every call. A long list also makes it harder for the model to pick the right one.

**Levels of detail**
1. Names only, always in the prompt.
2. Search: find names that match a word.
3. Describe: read the arguments and return shape of the chosen tool.

**Good names make search work.** `get_stock` can be found by "stock"; `tool_17` cannot. Put the words people use in the description.

**When search fails.** A search for "inventory" misses a tool that only says "stock". Return a helpful message when nothing matches, and let the model try another word. Larger systems search by meaning with embeddings.

**Trim results too**
- Return only the fields the task needs.
- Limit the number of rows and say how many more exist.
- In Code Mode, filter and add inside the program, and print the result only.
- Never cut silently: a cut list that looks complete gives a wrong answer.

**When not to bother.** With a handful of tools, put them all in the prompt. The extra search step costs more than it saves.

### More, only if the learner asks
**Embeddings** are lists of numbers that a model makes from text. Texts with similar meanings get similar numbers, so a search for "inventory" can find a tool that says "stock". This course does not build that search.

## Code
Teacher note: Show the code, not the output. Question: "Before any search, what does the model know about get_stock: its name, its description, or both?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: read the system message. Answer: only its name; the description arrives when search_tools finds it.

A real model sees 50 pretend tool names and one search tool. Here the model asks for the search as a tool call; in Code Mode its program would call the same function. To keep it short, the search also returns the descriptions, doing the job of `describe_tool`.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.
In this course, the full steps are under "Setup (once)" in lesson 2, "The Cost of One-by-One Tool Calls".

```python
import json, os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def chat(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

TOOLS = {f"tool_{i}": "Does one job for the shop." for i in range(48)}
TOOLS["get_order"] = "Get one order by its id."
TOOLS["get_stock"] = "How many units of a product are in stock."

full = "\n".join(f"{name}: {text}" for name, text in TOOLS.items())
names = " ".join(TOOLS)
print("full list:", len(full), "names only:", len(names))

def search_tools(word):
    return [n for n, text in TOOLS.items() if word in n or word in text]

lookup = {"type": "function", "function": {
    "name": "search_tools", "description": "Find tools by one word, such as order.",
    "parameters": {"type": "object", "required": ["word"],
                   "properties": {"word": {"type": "string"}}}}}

messages = [{"role": "system", "content": "Tool names: " + names},
            {"role": "user", "content": "Is product A in stock? First call "
             "search_tools, then say which tool you would use."}]
msg = chat(messages, tools=[lookup])
messages.append(msg.model_dump(exclude_none=True))
for call in msg.tool_calls or []:
    word = json.loads(call.function.arguments)["word"]
    found = {name: TOOLS[name] for name in search_tools(word)[:5]}
    print("search_tools", repr(word), "->", list(found))
    messages.append({"role": "tool", "tool_call_id": call.id,
                     "content": json.dumps(found)})
print("model:", chat(messages, tools=[lookup]).content)
```

How to read it:

- The system message holds only the names, not the descriptions.
- `search_tools` is plain Python: it looks for one word in names and descriptions.
- The loop returns at most 5 matches, with their descriptions, as the tool result.
- The last line calls the model again so it can use what it found.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
full list: 1806 names only: 393
search_tools 'stock' -> ['get_stock']
model: I would use get_stock.
```

## Wrap
Teacher note: Question: "In your own words: why should the model search for tools instead of getting every description?" Hint: What is sent in every request? Answer: Every description takes space in each request, so the model should see only the ones it needs.

In your own words, why should the model search for tools instead of getting every description?

Next, in "Approvals and Attacks": a note in the data gives your agent orders.
