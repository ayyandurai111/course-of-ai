# Lesson 4: Tool Design

Goal: Write tools that a model uses well, because the model only sees a name, a description and the inputs.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A developer builds an agent to answer questions about customer orders. Her `get_order` tool returns everything the database knows: forty fields, including internal codes and a long list of past events. First tests look fine. Then orders with many events arrive, and the agent starts giving wrong delivery dates. The model is not broken.

Teacher note (question): The tool returns forty fields and the agent reads the wrong date. What would you guess helps? A) Send only the few fields needed B) Send even more fields C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Return only the few fields that matter, with clear names, and explain them in the description.

## Concept

Each result was so long that the important facts were buried, and the tool description never said which field holds the delivery date. A tool is an action the model can ask for. Your code runs it, and the result goes back into the messages list.

The model never sees your code. It sees three things: a name, a description, and a list of inputs. A tool is a prompt in disguise.

**Return what the model needs, not what your database has.** A tool result goes into the messages list, where it costs money at every step. Her fix: six fields with clear names, and a description that explains what each one means.

**Creating a tool, in 3 steps.** Now that you know what the model sees, here is how to build a tool, using `get_delivery_date(order_id)`.

Step 1. Write a normal Python function.

    orders = {"1182": "Friday"}

    def get_delivery_date(order_id):
        return orders.get(order_id, "Error: no order with that id")

Step 2. Describe it to the model with a **schema**: a dictionary that says what the tool is called and what it needs.

    schema = {"type": "function", "function": {
        "name": "get_delivery_date",
        "description": "Delivery date of one order.",
        "parameters": {"type": "object",
            "properties": {"order_id": {"type": "string"}},
            "required": ["order_id"]}}}

- `type` is `"function"`: this tool is a function.
- `function` holds the details. `name` and `description` are what the model reads.
- `parameters` describes the inputs. Its `type` is `"object"`, which means a set of named values.
- `properties` lists each input and its type, such as `"string"` or `"integer"`.
- `required` lists the inputs that must be given.

The `tool()` helper in the code builds this same dictionary:

    tool("get_delivery_date", "Delivery date of one order.", "order_id")

It makes every input a required string. For other types, write the dictionary yourself. The helper **only describes**. It does not run or look up anything.

Step 3. Send the schema with `tools=[schema]`. When the model asks, run your function and send the result back, as in "The Agent Loop".

    msg = ask(messages, tools=[schema])
    if msg.tool_calls:
        messages.append(msg.model_dump(exclude_none=True))
        for call in msg.tool_calls:
            args = json.loads(call.function.arguments)
            messages.append({"role": "tool", "tool_call_id": call.id,
                "content": get_delivery_date(args.get("order_id"))})
        msg = ask(messages, tools=[schema])

What goes wrong: a name in the schema that does not match your code, or a missing argument. `args.get` then gives `None`, and your function returns its error text.

### Go deeper (only if the learner asks)
Read this tool the way the model reads it: name `search`, description "Searches.", one input `q`. Searches what? Files? The web? A database? What should `q` look like: one word, a sentence, a regular expression? What comes back? When should the model use it, and when not? The model knows none of them, so it guesses, and guessing is where agents go wrong.

Anthropic's engineering post "Writing effective tools for agents — with agents" (September 2025) says a tool is a contract between normal software, which always behaves the same way, and a model, which does not. Design tools for the model, not just as wrappers around your old functions, and test them with real tasks.

**Fewer, better tools.** It is tempting to turn every function into a tool. Each extra tool is one more thing the model must read and choose between. You might start with `list_users`, `list_events`, `create_event` and `check_free_time`. To book one meeting the model must call three or four of them in order and carry results between calls. Ask: what job is the model trying to do, and can one tool do the whole job?

**Say what it does, when to use it, and when not to.** Compare "Reads a file." with "Read one text file and return its content. Use list_files first if you are not sure of the path. Long files are cut off, and the end of the result says how much was cut." The second is longer and every sentence helps. Input names matter too: `path` is better than `p`. If a value needs a certain format, show an example.

**Return what the model needs, not what your database has.** A tool result is for the model, and it goes into the messages list where it costs money at every step. Trim it. Return a name, not a long internal id, unless the model must use the id later. If a result could be very large, cut it off and say so: "Cut off: 8,000 more characters." Without that note the model may think it has seen everything and answer with full confidence.

**Keep risky tools apart.** Some tools only look, like reading a file. Others change things, like deleting one. Do not mix them in one tool with a "mode" input. Keep `read_file` and `delete_file` separate, so your safety code ("Safety and Sandboxing") can treat them differently, for example by asking a person before any delete.

Teacher note (question): Which tool will a model use better? A) `search`: "Searches." B) `find_files`: "Finds files whose name contains a word. Returns up to 20 paths." C) `f1`: "Helper." D) `do_it`: "Does everything."
Teacher note (hint): The model reads only name, description and inputs. Then ask instead: "Which one could a new teammate use without asking you a question?"
Teacher note (answer): B. A clear description removes guessing.

## Code

The same real question with two sets of tools: vague ones and clear ones.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

def tool(name, description, *inputs):
    return {"type": "function", "function": {
        "name": name, "description": description,
        "parameters": {"type": "object", "required": list(inputs),
                       "properties": {i: {"type": "string"} for i in inputs}}}}

question = [{"role": "user", "content": "When will order 1182 arrive? Use a tool."}]

def first_choice(tools):
    msg = ask(question, tools=tools)
    return msg.tool_calls[0].function.name if msg.tool_calls else "no tool"

vague = [tool("f1", "Helper.", "x"), tool("f2", "Gets data.", "x")]
clear = [tool("find_customer", "Find a customer's address by name.", "name"),
         tool("get_delivery_date", "Delivery date of one order.", "order_id")]

print("vague tools ->", first_choice(vague))
print("clear tools ->", first_choice(clear))
```

How to read it:

- `first_choice` asks the same question and returns the name of the first tool picked.
- `vague` and `clear` are two sets of tool descriptions.
- No tool is ever run here; only the choice is printed.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
vague tools -> f2
clear tools -> get_delivery_date
```

Teacher note (question): With which set can the model choose with good reason?
Teacher note (hint): The model sees only names, descriptions and inputs.
Teacher note (answer): The clear set. With vague tools it has to guess.

## Wrap

Most teams do not want to rewrite the same tools for every agent. Next, "MCP and Integrations": write a tool once and let any agent use it.

### Go deeper (only if the learner asks)
**Make errors useful.** Compare `Error: [Errno 2] No such file or directory: 'nothing.txt'` with `No file at 'nothing.txt'. Files in '.': helpers.py, inventory.py, main.py`. The second gives the model what it needs for the next step. Every error message is a hint: say what went wrong and what to try.

Teacher note (question): In one line: why does the model need a clear tool description?
Teacher note (hint): What can the model see of your tool?
Teacher note (answer): The model never sees the code, only the name, description and inputs, so it chooses from those.
