# Lesson 2: The Cost of One-by-One Tool Calls

Goal: See why normal tool calling grows expensive, and compare it with Code Mode.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "Why would the 10th call cost more than the 1st? A) the tool gets slower B) more text is sent to the model each time C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; the idea comes next.

An agent makes 10 tool calls, and every result is long. Each call worked. Yet the 10th call to the model costs much more than the 1st.

Why do you think that is?

## Concept
Teacher note: Link to their guess. Question: "On the call after page 3, what is sent? A) only page 3 B) only the question C) the question and all three pages". Hint: the model forgets between calls. Second question if wrong: "Where do earlier results live between calls? A) inside the model B) in the conversation your program sends again C) in the tool" (B). Answer: C.

A model reads **tokens**, small pieces of text, and you pay for them. It has no memory between calls, so your program sends the **whole conversation again** every time: the question, every tool call and every result.

    call 1: question
    call 2: question + page 1
    call 3: question + page 1 + page 2

With pages of equal size you pay for 1 page, then 2, then 3, and so on. That grows much faster than the number of calls.

### How to build it: a tool and a model call
Every request and result in that list comes from a tool, so here is how to make one. A **tool** is a function your program offers to the model. A shop agent might need `get_delivery_date(order_id)`.

**Step 1. Write a normal Python function.** It does the work.

    DATES = {1182: "2027-01-09"}

    def get_delivery_date(order_id):
        if order_id not in DATES:
            return "No order " + str(order_id)
        return DATES[order_id]

**Step 2. Describe it with a schema.** The model cannot see your code. A **schema** is a dictionary that says what it may ask for.

    tool = {"type": "function", "function": {
        "name": "get_delivery_date",
        "description": "Delivery date of one order.",
        "parameters": {"type": "object",
            "properties": {"order_id": {"type": "integer"}},
            "required": ["order_id"]}}}

- `type` and `function`: this tool is a function, described inside `function`.
- `name` is what the model asks for. `description` says when to use it.
- `parameters` lists the inputs; `"object"` means named inputs. `properties` gives each one a type. `required` names those it must send.

The schema only describes. It runs nothing.

**Step 3. Call the model.** The sample's `chat` function is made of these parts:

- `OpenAI(base_url=..., api_key=...)` makes the **client**, which sends requests. `base_url` points it at NVIDIA. The key comes from `os.environ`, so it is never in your file; if it is not set you get a `KeyError`.
- `model` picks the model. `os.environ.get` lets you change it without editing the code.
- `messages` is a list of dictionaries, each with a **role**: `system` (standing instructions), `user` (the person), `assistant` (the model) or `tool` (a result).
- `max_tokens` is the longest reply allowed; too small cuts it off.
- `extra_body` adds fields the package has no argument for. Here it turns "thinking" off; other models may not use this setting.
- `**extra` passes more settings on, such as `tools=[tool]`.
- `reply.choices[0].message` is the answer: `.content` is text, `.tool_calls` is a list of requests, or `None`.

**Step 4. Run the request and send the result back.** Each request has an `id`, a `function.name` and `function.arguments`. The arguments are a **JSON string** such as `'{"order_id": 1182}'`, so `json.loads` turns it into a dictionary. Check it first, because the model wrote it:

    def run_tool(call):
        if call.function.name != "get_delivery_date":
            return "Unknown tool"
        try:
            args = json.loads(call.function.arguments)
            return get_delivery_date(**args)
        except (ValueError, TypeError) as e:
            return "Error: " + str(e)

`**args` turns the dictionary into named inputs. Bad JSON, or a missing or extra input, comes back as error text the model can act on.

    msg = chat(messages, tools=[tool])
    messages.append(msg.model_dump(exclude_none=True))
    for call in msg.tool_calls or []:
        messages.append({"role": "tool", "tool_call_id": call.id,
                         "content": json.dumps(run_tool(call))})
    if msg.tool_calls:
        msg = chat(messages, tools=[tool])
    print(msg.content)

`model_dump` turns the reply into a plain dictionary; `exclude_none` drops empty fields. The `tool_call_id` says which request each `tool` message answers. The sample below does the same with `list_orders`, slicing the list to get one page.

### Go deeper (only if the learner asks)
**Why the whole conversation goes again.** A model call keeps nothing. Each request must carry the question, each tool request and each result. What the model saw in call 2 is unknown to it in call 3 unless you send it again.

**Count it with equal pages.** Say each page adds about 1,000 tokens to a short question. Call 2 carries about 1,000 tokens of rows, call 3 about 2,000, call 4 about 3,000. Three pages cost about 6,000 row tokens in total. Ten pages would cost about 55,000. The calls grew a few times; the total grew far more.

**What it costs you**
- Money, because input tokens are billed on every call.
- Time, because a longer request takes longer to read, and each tool call waits for another model call.
- Accuracy, because the model has to add numbers out of a long text, which it is weak at.
- Room, because every model has a limit on how much one request can hold.

**Ways to reduce it without Code Mode**
- Return fewer fields: only `total` is needed to add totals.
- Let one tool do the job, such as `sum_orders(status)`.
- Cut or summarize old results once they have been used.
- Some providers discount repeated text (prompt caching). It lowers the price of repeats, not the size.

**When the cost does not matter.** One or two calls with small results are fine with normal tool calling. The problem appears with loops, many pages, big results or many tools. Measure your own task before changing anything.

## Code
Teacher note: Show the code, not the output. Question: "From one call to the next, what happens to the number of characters sent: same, or growing?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: nothing is ever removed from `messages`. Answer: it grows with every page, because the whole list is sent again.

A real model on NVIDIA's free API reads three pages of orders, one tool call at a time. The program counts the characters in what it sends (characters are not tokens, but they grow the same way).

### Setup (once)

1. Make a free account at build.nvidia.com and create an API key. The free API has rate limits and is meant for learning.
2. Install the package: `pip install openai`
3. Set the key in your own terminal. Never paste it into the chat or into your code.
   Windows PowerShell: `$env:NVIDIA_API_KEY="your key"`
   Mac or Linux: `export NVIDIA_API_KEY="your key"`

Models on the free API change. If you get an error that the model is not found, pick another chat model on build.nvidia.com and set it in `NVIDIA_MODEL`.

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

orders = [{"id": i, "status": "delivered", "total": 30} for i in range(60)]
tools = [{"type": "function", "function": {
    "name": "list_orders", "description": "One page of 20 orders. There are 3 pages.",
    "parameters": {"type": "object", "required": ["page"],
                   "properties": {"page": {"type": "integer"}}}}}]
messages = [{"role": "user", "content": "Add up all order totals. "
             "Read one page at a time, pages 1 to 3."}]

sent = 0
for call_number in range(1, 7):
    size = len(json.dumps(messages))
    sent += size
    print("call", call_number, "sends", size, "characters")
    msg = chat(messages, tools=tools)
    if not msg.tool_calls:
        break
    messages.append(msg.model_dump(exclude_none=True))
    for call in msg.tool_calls:
        page = json.loads(call.function.arguments)["page"]
        rows = orders[(page - 1) * 20 : page * 20]
        messages.append({"role": "tool", "tool_call_id": call.id,
                         "content": json.dumps(rows)})
print("sent in total:", sent)
```

How to read it:

- `messages` is the whole conversation, and it starts with only the question.
- `size` measures the list just before it is sent.
- Every tool request and every page of rows is appended to `messages`, and nothing is taken out.
- The loop ends when the model stops asking for pages, or after 6 calls.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
call 1 sends 96 characters
call 2 sends 1413 characters
call 3 sends 2740 characters
call 4 sends 4067 characters
sent in total: 8316
```

## Wrap
Teacher note: Question: "In your own words: why does normal tool calling get so expensive with many results?" Hint: what is sent again? Answer: every earlier result is sent again on every call.

Real token counts come from the model service (each reply reports them), and a model may take a different path each run. A small job with one call may not gain at all.

In your own words, why does normal calling get so expensive here?

Next, in "Write Code, Not Calls": the model writes the loop itself.
