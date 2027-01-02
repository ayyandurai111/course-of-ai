# Lesson 3: The Agent Loop

Goal: Understand the loop at the heart of every agent: call the model, run the tool, call again.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

You ask your agent: "Find the Python files and tell me what the first one does." The model answers once: "I want to list the files." Then it stops. Nothing else happens, and the job needs several steps.

Teacher note (question): The job needs several steps but the model stopped after one. What do you think should happen next? A) Wait, it will continue alone B) Our program does the step and asks it again C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Run the requested tool, give the result back to the model, and call it again, until it asks for nothing more.

## Concept

An agent is built from three simple things. A model call sends text to the model and gets text back. A tool call is the model asking your program to run something, such as reading a file. A loop repeats some code until a condition is met.

The model never "keeps going" on its own. Each time it answers, it stops. The loop is just that: call, act, call again. If it does not ask for a tool, the job is done and you show the answer.

The model remembers nothing between calls. So on every step, the loop sends the whole conversation again. That list of messages is the only memory the agent has during a run.

If your program wants a second step, the program must call the model again. The flow: ask the model. If it asks for a tool, run the tool, add the result to the list of messages, and ask again. So on every step, the loop sends the whole conversation again: your goal, every tool request, and every result so far. Also stop when the step limit is reached.

**Reading a tool request.** "Ask the model, run the tool" needs code that reads what the model asked for. Say the model wants `get_delivery_date`, a function you wrote to look up one order. The answer has no text to show. Instead, `msg.tool_calls` is a list of requests.

- `call.id` is the label of this request.
- `call.function.name` is the tool's name, such as `"get_delivery_date"`.
- `call.function.arguments` is a **JSON string**, such as `'{"order_id": "1182"}'`. `json.loads` turns it into a dictionary.

Your loop handles them like this:

    messages.append(msg.model_dump(exclude_none=True))
    for call in msg.tool_calls:
        args = json.loads(call.function.arguments or "{}")
        result = get_delivery_date(args.get("order_id"))
        messages.append({"role": "tool",
                         "tool_call_id": call.id,
                         "content": str(result)})

`model_dump` turns the model's answer into a plain dictionary. `exclude_none=True` leaves out empty fields. Append it **first**, then one `tool` message for each request. `tool_call_id` says which request each result answers.

What goes wrong: the JSON can be broken, or an argument can be missing or invented. Check, and send the problem back as text:

    try:
        args = json.loads(call.function.arguments or "{}")
        result = get_delivery_date(args["order_id"])
    except (json.JSONDecodeError, KeyError) as e:
        result = f"Error: bad arguments ({e}). Send order_id."

Check the name too. Run only tools you know, and answer anything else with `"Error: unknown tool"`.

**The tool list.** The sample also builds a `tools` list with a small `tool()` helper. It only writes each tool's description as a dictionary, so the model knows what it may ask for. `run_tool` does the work. The next lesson, "Tool Design", opens up that dictionary.

### Go deeper (only if the learner asks)
It is also why long runs get slow and expensive: the list gets longer every step. You will deal with that in "Context Engineering".

**The matching ids.** Every tool request has an `id`, and every result goes back in a message with the role `tool` and the same `tool_call_id`. If you forget one, the API refuses the next call. This is one of the most common bugs in a first loop.

**Errors go back to the model.** When a tool fails, the loop does not crash. It sends the error text back as the result, and the text starts with `Error:`. This API has no special flag for errors, so the words tell the model what happened. Often the model reads the error and tries something else. A crash gives it no chance to recover.

One more thing: the model can ask for several tools in one answer. The loop goes through every request and adds one `tool` message for each.

Teacher note (question): The tool has run. What must the loop do with the result? A) Print it and stop B) Keep it in a variable the model cannot see C) Send only the result, without the history D) Add it to the messages and call the model again
Teacher note (hint): The model remembers nothing. Then ask instead: "On the next call, how would the model know what the tool returned?"
Teacher note (answer): D. The result joins the messages list and the whole list is sent again.

## Code

A real agent loop. The model chooses the tools; your loop runs them and sends back the results.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import json, os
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

files = {"helpers.py": "def price(cents): return cents / 100",
         "main.py": "from helpers import price"}

def run_tool(name, args):
    if name == "list_files":
        return ", ".join(files)
    return files.get(args.get("path"), "Error: no such file")

tools = [tool("list_files", "List the file names."),
         tool("read_file", "Read one file.", "path")]
messages = [{"role": "user", "content": "What does helpers.py do? "
             "List the files first, then read it."}]

for step in range(6):                                  # step limit
    msg = ask(messages, tools=tools)
    messages.append(msg.model_dump(exclude_none=True))
    if not msg.tool_calls:                             # no request: done
        print("answer:", msg.content)
        break
    for call in msg.tool_calls:
        args = json.loads(call.function.arguments or "{}")
        print("ran", call.function.name)
        messages.append({"role": "tool", "tool_call_id": call.id,
                         "content": run_tool(call.function.name, args)})
```

How to read it:

- `run_tool` is where your program does the work the model asked for.
- `for step in range(6)` is the loop, with a step limit.
- Each model request and each tool result is appended to `messages`.
- The loop ends when an answer has no tool requests.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
ran list_files
ran read_file
answer: helpers.py turns cents into a price.
```

Teacher note (question): Which tools will the model ask for, and in what order?
Teacher note (hint): Read the goal it was given.
Teacher note (answer): list_files, then read_file, then an answer with no tool request.

## Wrap

The model saying "I am done" is the normal way out, but you should not trust it alone. Next, in "Tool Design": how does the model choose between `list_files` and `read_file`, when it only has their short descriptions?

### Go deeper (only if the learner asks)
Real loops also stop when the step limit is reached, when a time or money limit is reached, when the user cancels, or when the agent keeps repeating the same tool call with the same input, which usually means it is stuck.

Start with a very low step limit and a visible printout of every step. It is much easier to raise a limit later than to explain a surprise bill.

**The stop check.** The loop ends when the answer has no tool requests in it (`tool_calls` is empty). The model decides when the job is done. (The answer also has a `finish_reason`. If it is `length`, the answer was cut off by `max_tokens`, and a real program should treat that case on its own.)

**The step limit.** `MAX_STEPS` is not optional. Without it, a confused agent can loop until your money runs out. The number 10 is not special. Pick a small number first and raise it only when real tasks need more.

The model sends the tool arguments as JSON text, so the loop turns them into a dictionary with `json.loads`. If the text is broken, send the model the error so it can try again. Some models first write a long private note to themselves, and that note uses part of `max_tokens` before the real answer starts. A small agent does not need it.

Teacher note (question): In one line: why does an agent need a step limit even if the model usually stops by itself?
Teacher note (hint): What happens on the night the model does not stop?
Teacher note (answer): A confused model can repeat forever; the limit is in code, so it always ends the run.
