# Lesson 3: Tools

Goal: give the model tools by writing them with the @tool decorator, then run one tool call by hand to see what an agent loop does.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A developer asks which file in her project is the longest. The model never opened a file, yet it answers. She tries to make the model ask her program for help, in plain Python, by reading its text.

```python
reply = "Sure, I will list the files for you."   # what the model wrote

if reply.startswith("CALL list_files"):
    print("running list_files")
else:
    print("Nothing ran:", reply)
```

It prints:

```text
Nothing ran: Sure, I will list the files for you.
```

**Your guess:** How should the model ask for an action so her program can rely on it? A) In a normal sentence that her program searches B) In a fixed form with the action's name and its details in separate fields C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "Where does the model get the information it uses to decide when to call one of your tools?" Options: A) From reading the Python code inside the function; B) From whatever the tool returned the last time; C) From the tool's name, description and typed arguments. Right: C. Hint: think about what `@tool` hands to the model.

A **tool** is a normal Python function that the model may ask your program to run. `@tool` gives it a name (the function name), a description (the docstring) and typed arguments, and `bind_tools` tells the model about those three things. The model never runs anything. Its request comes back in `.tool_calls`.

    model -> "please run list_files, path='.'" -> your program runs it -> result -> model

### Build it: a tool from start to finish
You just saw that `@tool` gives the model a name, a description and arguments. Here are the three steps, for an order shop.

**1. Write a normal function** and add `@tool`:

    from langchain.tools import tool

    @tool
    def get_delivery_date(order_id: str) -> str:
        """Look up when an order will arrive."""
        return {"A17": "Friday"}.get(order_id, "unknown order")

**2. The decorator describes it.** This description is the **schema**, and the model gets it instead of your code:

    {"type": "function", "function": {
        "name": "get_delivery_date",            # function name
        "description": "Look up when an order will arrive.",  # docstring
        "parameters": {"type": "object",
            "properties": {"order_id": {"type": "string"}},   # type hint
            "required": ["order_id"]}}}         # it has no default

The schema only describes. It runs nothing.

**3. Run the request and send the result back** (`model` is your `ChatOpenAI`):

    from langchain.messages import HumanMessage, ToolMessage

    ask = model.bind_tools([get_delivery_date])
    messages = [HumanMessage("When does order A17 arrive?")]
    reply = ask.invoke(messages)
    messages.append(reply)
    by_name = {"get_delivery_date": get_delivery_date}
    for call in reply.tool_calls:
        result = by_name[call["name"]].invoke(call["args"])
        messages.append(ToolMessage(result, tool_call_id=call["id"]))
    print(ask.invoke(messages).text)

You get back the final answer, and `.text` is its words. What goes wrong: if the model leaves out `order_id`, `.invoke` raises a `ValidationError`. Catch it and put the error text in the `ToolMessage`, so the model can try again. A tool name that is not in `by_name` raises a `KeyError`.

### More detail (only if the learner asks)

Try a small experiment. A developer asks a model: "Which file in my project is the longest?" The model answers with a confident guess: "Probably main.py, around 200 lines." It never opened a single file. A model only works with text. It cannot read a folder, run a program or open a web page. It can only write words.

A **tool** fixes this. A tool is a normal Python function that the model may ask your program to run. The model never runs anything itself. It writes a request ("please run list_files with path '.'"), your program runs the function, and the result goes back to the model as a message.

### Writing a tool: the @tool decorator
LangChain turns a function into a tool with the decorator `@tool`, imported from `langchain.tools`:

    @tool
    def read_file(path: str) -> str:
        """Read one text file and return its content."""

The model sees exactly three things about every tool, and nothing else:

- **The name.** It comes from the function name. You can choose another with `@tool("other_name")`.
- **The description.** It comes from the docstring (the text in triple quotes). You can also give it as `@tool(description="...")`. A tool without a description is an error: LangChain refuses to build it. This text is how the model decides when to use the tool, so write it for the model.
- **The arguments.** They come from the parameters and their type hints (`path: str`). A parameter with a default value, such as `path: str = "."`, is optional. For a richer description of the arguments you can pass `args_schema=` with a Pydantic class. The Structured Output lesson shows Pydantic.

The function's return value goes back to the model. Return short text. If a file is huge, cut it and say how much was cut. When something goes wrong in a known way (a wrong path), return a helpful message ("No file at 'x'. Files in '.': a.py, b.py") instead of crashing: the model can read the hint and try again.

### Looking at a tool, and running it yourself
A tool made with `@tool` is an object. These parts are useful:

- `tool.name`, `tool.description` and `tool.args` show what the model sees.
- `tool.invoke({"path": "notes.md"})` runs the tool yourself. The input is a dictionary with the argument names. This is exactly what an agent does later, and it also makes tools easy to test.

### Telling the model about the tools: bind_tools
A model does not know about your tools until you tell it. `model.bind_tools([tool_one, tool_two])` returns a new model that sends the tool definitions with every call. Keep the result: it is the model you call.

### The model's request: tool_calls
When the model wants a tool, its answer (an `AIMessage`) has an empty text and a list in `.tool_calls`. Each item is a dictionary with three keys:

- `name`: which tool
- `args`: a dictionary of the arguments
- `id`: a label that links this request to its result

If `.tool_calls` is empty, the model just answered in text.

### Closing the circle by hand
Using a tool takes four moves:

1. Call the model (with the tools bound). Read `.tool_calls`.
2. Run each tool yourself with `tool.invoke(call["args"])`.
3. Wrap each result in a `ToolMessage(content=result, tool_call_id=call["id"])`. The id tells the model which request this answers.
4. Call the model again with the whole list: your first messages, the model's own `AIMessage` with the tool calls, and the `ToolMessage` results. Now the model can write its answer.

The model may ask for more tools again. Repeating the moves until it stops is a loop, and that loop is what `create_agent` gives you in the next lesson.

### Good tools
A good tool has a clear description, short results, hints in its errors, and limits. The tools in this course touch only one folder, called the workspace. A path that leads outside it, such as `/etc/passwd` or `../..`, is refused. This "fence" matters because the model can be tricked or can make mistakes, so the safety must live in your code, not in the prompt.

### From the course's full project
The tool logic can live in plain functions, which makes them easy to test: they need no model and no key. Experiments: delete the docstring of one tool and read the error. Ask it to read `../../etc/passwd`: your code answers with a hint and does not leave the folder.

## Code
Teacher note: Show the code. Ask: "Will the list of files be printed?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.tools import tool

@tool
def list_files(path: str = ".") -> str:
    """List the files in a folder of the project."""
    return "app.py, notes.md"

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0).bind_tools([list_files])

reply = model.invoke("Which files are in this folder? Use your tool.")
print("text:", repr(reply.content))
for call in reply.tool_calls:
    print("request:", call["name"], call["args"])
```

How to read it:

- `@tool` turns the function into a tool object with a name, a description and arguments.
- `bind_tools` returns a model that sends that description with every call.
- `invoke` makes one call to the model.
- The loop prints each request's name and arguments. No line calls the function.
- `repr` shows the quotes around a text, so you can see that it is empty.

One example run (your wording may differ):

```text
text: ''
request: list_files {'path': '.'}
```

## Wrap
Teacher note: Ask: "Why does your program, and not the model, run the function?" One line from them. Then this teaser: "The next lesson runs this loop for you with one function."
