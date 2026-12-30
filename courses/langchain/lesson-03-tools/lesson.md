# Lesson 3: Tools

Goal: give the model tools by writing them with the @tool decorator, then run one tool call by hand to see what an agent loop does.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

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

**Your guess:** How would you make the model ask for an action in a form your program can trust?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Where does the model get the information it uses to decide when to call one of your tools?" Options: A) From reading the Python code inside the function; B) From the .env file that holds the project settings; C) From whatever the tool returned the last time; D) From the tool's name, description and typed arguments. Right: D. Hint: point back at the plain Python.

A tool is a normal Python function that the model may ask your program to run. `@tool` gives it a name, a description and typed arguments, and `bind_tools` tells the model about it. The request comes back in `.tool_calls`.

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
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

@tool
def list_files(path: str = ".") -> str:
    """List the files in a folder of the project."""
    return "app.py, notes.md"

model = FakeModel(messages=iter([AIMessage("", tool_calls=[
    {"name": "list_files", "args": {"path": "."}, "id": "call_1"}])])).bind_tools([list_files])
reply = model.invoke("Which files are in this folder?")
print("text:", repr(reply.content))
print("tool_calls:", reply.tool_calls)
```

Expected:

```text
text: ''
tool_calls: [{'name': 'list_files', 'args': {'path': '.'}, 'id': 'call_1', 'type': 'tool_call'}]
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: name the object to look at, not the code. Do not show the answer below until they have tried twice.

The model asked, but nothing ran. A request is not a result.

Run the same code again.

It prints:

```text
text: ''
tool_calls: [{'name': 'list_files', 'args': {'path': '.'}, 'id': 'call_1', 'type': 'tool_call'}]
```

Answer (for the teacher):

```python
for call in reply.tool_calls:
    print(list_files.invoke(call["args"]))
```

With the fix it prints:

```text
text: ''
tool_calls: [{'name': 'list_files', 'args': {'path': '.'}, 'id': 'call_1', 'type': 'tool_call'}]
app.py, notes.md
```

## Wrap
Teacher note: Ask: "Why does your program, and not the model, run the function?" One line from them. Then this teaser: "The next lesson runs this loop for you with one function."
