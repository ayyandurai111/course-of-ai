# Lesson 5: Loading in Layers, and Scripts

Goal: Know the three levels of a skill, and when to hand exact work to a script.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "Forty skills, all in the prompt. What would you change? A) use a bigger model B) keep only a short label for each in the prompt, and fetch the rest when needed C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; the idea comes next.

A team has forty skills. It puts the full text of every skill in the prompt. The agent becomes slow and expensive, and it starts to mix up the instructions of different skills.

What would you change?

## Concept
Teacher note: Link to their guess. Question: "When is a file in references/ read? A) always B) when the skill body asks for it C) when the agent starts". Hint: it can be long because it usually costs nothing. Second question if wrong: "Which part is always in the prompt? A) the body B) the scripts C) the name and description" (C). Answer: B.

The fix is called **progressive disclosure**. A skill has three levels:

1. **Name and description:** about a hundred tokens, always in the prompt.
2. **Body:** loaded when the agent picks the skill. Keeping it under 5,000 tokens is recommended.
3. **Files:** notes in `references/` and programs in `scripts/`, used only when the body says so.

For example, forty skills with 5,000-token bodies are 200000 tokens if all are loaded. In layers it is 40 labels of 100 tokens and one body: 9000.

    label (always) -> body (when picked) -> script (when the body says)

Models are good at judgment and weak at exact work, such as adding thirty numbers. A program is exact and always the same.

To get the next level, the model has to ask for it, and it asks with a **tool**: a Python function of yours that the model may ask your program to run. The model never runs it itself. You make one in 3 steps. Here is a small shop example.

**Step 1.** Write a normal function.

    def get_delivery_date(order_id):
        dates = {"1182": "12 March"}
        return dates.get(order_id, "Error: unknown order")

**Step 2.** Describe it to the model with a **schema**, a dictionary.

    schema = {"type": "function", "function": {
        "name": "get_delivery_date",
        "description": "Finds the delivery date of an order.",
        "parameters": {"type": "object",
            "properties": {"order_id": {"type": "string"}},
            "required": ["order_id"]}}}

- `type` says this tool is a function; `function` describes it.
- `name` is what the model asks for.
- `description` says when to use it. The model chooses by it, as it does with a skill.
- `parameters` lists the inputs. Its `type`, `object`, means named values.
- `properties` gives each input and its type; `required` names the ones that must be given.

**Step 3.** Send the schema. When the model asks, run the function and send the result back.

    msg = chat(messages, tools=[schema])
    if msg.tool_calls:
        messages.append(msg.model_dump(exclude_none=True))
        for call in msg.tool_calls:
            args = json.loads(call.function.arguments)
            result = get_delivery_date(args.get("order_id", ""))
            messages.append({"role": "tool",
                "tool_call_id": call.id, "content": result})
        msg = chat(messages, tools=[schema])

- `msg.tool_calls` is the list of requests. It is empty when the model just answers.
- `call.function.name` is the tool it wants. `call.function.arguments` is a **JSON string**, such as `'{"order_id": "1182"}'`; `json.loads` makes it a dictionary.
- `model_dump(exclude_none=True)` turns the model's message into a dictionary without its empty fields. Add it before the results.
- Each result is a `tool` message. Its `tool_call_id` equals `call.id`, which says what it answers.

A model can leave out an argument or send a wrong one. Here the function then returns an error text, which the model can read and try again. Broken JSON makes `json.loads` raise `json.JSONDecodeError`, so real code catches it and sends the error back as the result.

The Code step builds this dictionary with a short helper: `tool("run_script", "path")` is a schema named `run_script` with one required string, `path`. It has no `description`, so the model goes by the name and the prompt; add one in your own tools. The helper only describes. `run_tool` does the work.

The Code step also types `label` and `body` by hand. From a real file, split at the `---` lines:

    with open("expense-report/SKILL.md", encoding="utf-8") as f:
        _, front, body = f.read().split("---", 2)
    label = front.strip()  # the name and description lines

This cuts at the first two `---`. It fails if they are missing, or cuts wrongly if a value contains `---`.

For level 3 notes, give the model a `read_file` tool, and check the path before opening:

    from pathlib import Path
    root = Path("expense-report").resolve()

    def read_file(path):
        file = (root / path).resolve()
        if not file.is_relative_to(root) or not file.is_file():
            return "Error: no such file in this skill"
        return file.read_text(encoding="utf-8")

`resolve` works out any `..`, so a path that leads out of the skill folder is refused (Python 3.9 or later).

A real script also needs input. Pass it as a list of arguments, which the script reads from `sys.argv`:

    # in scripts/total.py
    print(sum(float(x) for x in sys.argv[1:]))

    # in your program
    cmd = [sys.executable, "expense-report/scripts/total.py", "48.50", "9.00"]

The script needs `import sys`. Because `cmd` is a list and no shell is used, the text is never run as a command.

### Go deeper (only if the learner asks)
**Why layers work.** The model pays attention and tokens for what is in front of it. A label is enough to choose, and the rest can wait.

**What goes where**
- Body: the steps needed in almost every run.
- `references/`: long tables, policies or rare cases. Say in the body when to read them, for example: for foreign currency, read references/currency.md.
- `scripts/`: exact work such as sums, format checks and file conversion.

**A good script**
- Does one job and prints a short, clear result.
- Exits with an error message that says what to fix.
- Takes input as arguments or a file. The sample has the amounts written inside it, which is only for learning.

**Safety.** A script runs with your permissions. Run only paths you allow, as `run_tool` does, pass no secrets, set a time limit, and read a script before using it.

**The answer can still be wrong.** The model may skip the script or change its number when copying. Say "copy its number exactly", and check important totals in code.

## Code
Teacher note: Show the code, not the output. Question: "Before the model loads the skill, can it know that a script exists?" Then they run it and report. Call next_stage only after the run. Hint: what is in the system message? Answer: no; only the label is sent, and the script is named in the body.

All three levels on a real model: the label, the body, and a real script file that your program runs.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

In this course, the full steps are under "Setup (once)" in "The Anatomy of a Skill".

```python
import json, os, subprocess, sys
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def chat(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

os.makedirs("expense-report/scripts", exist_ok=True)
with open("expense-report/scripts/total.py", "w") as f:
    f.write("print(sum([48.50, 62.00, 120.00, 34.25, 120.00, 18.75, 12.50, 48.50, 9.00]))")

label = "expense-report: Builds an expense report. Use for receipts."
body = "Run scripts/total.py and copy its number. Never add amounts yourself."

def run_tool(name, args):
    if name == "load_skill":
        return body
    if args.get("path") != "scripts/total.py":
        return "Error: no such script"
    return subprocess.run([sys.executable, "expense-report/scripts/total.py"], env={},
                          capture_output=True, text=True, timeout=10).stdout

def tool(name, key):
    return {"type": "function", "function": {
        "name": name, "parameters": {"type": "object", "required": [key],
                                     "properties": {key: {"type": "string"}}}}}

tools = [tool("load_skill", "name"), tool("run_script", "path")]
messages = [{"role": "system", "content": "Load a skill before its job. Skills:\n" + label},
            {"role": "user", "content": "Make my expense report total."}]
for step in range(5):
    msg = chat(messages, tools=tools)
    if not msg.tool_calls:
        print("answer:", msg.content)
        break
    messages.append(msg.model_dump(exclude_none=True))
    for call in msg.tool_calls:
        result = run_tool(call.function.name, json.loads(call.function.arguments))
        print(call.function.name, "->", result.strip())
        messages.append({"role": "tool", "tool_call_id": call.id, "content": result})
```

How to read it:

- The script is written to `expense-report/scripts/`, inside the skill folder.
- Only `label` is in the first request; `body` arrives through `load_skill`.
- `run_tool` accepts one script path and runs it with an empty environment and a time limit.
- The loop sends each result back until the model answers.

Those four points are the outline. Here is how the two tools are built, with the same 3 steps.

**`load_skill`** gives level 2. The function is the first branch of `run_tool`, which returns the body. The schema is `tool("load_skill", "name")`. When the model asks, the body goes back as a `tool` message, and only then is it in the conversation. With one skill the sample ignores `name`. With many, keep a dictionary from name to body, and return an error for an unknown name.

**`run_script`** gives level 3. Build it like this:

1. Allow one path. `args.get("path") != "scripts/total.py"` returns an error for any other path, or none. The model writes this argument, so without the check it could name any file. The sample runs its own fixed path, not the model's text.
2. `subprocess.run([sys.executable, ...])` runs the script with the same Python. `capture_output=True, text=True` puts what it printed in `.stdout`, as a string.
3. `env={}` passes no environment variables, so the script does not get your key. If Python will not start this way on Windows, use `env={"SYSTEMROOT": os.environ["SYSTEMROOT"]}`.
4. `timeout=10` stops the script after 10 seconds, so a stuck one cannot freeze your agent. It raises `subprocess.TimeoutExpired`; catch it in real code and return an error text.
5. A crashed script writes its error to `.stderr`, and `.stdout` may be empty. In real code, if `.returncode` is not 0, return `.stderr`.

`range(5)` limits the loop to 5 model calls, so it cannot go on forever. The sample treats every name except `load_skill` as `run_script`; check both names in real code.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
load_skill -> Run scripts/total.py and copy its number. Never add amounts yourself.
run_script -> 473.5
answer: The total is 473.50.
```

## Wrap
Teacher note: Question: "In your own words: why put exact work in a script?" Hint: compare how a model and a program add. Answer: a program is exact and always the same, and only its output enters the conversation.

A script runs with real power, so a good agent keeps walls around it: paths stay inside the skill folder, and the script gets no secrets and a time limit.

In your own words, why put exact work in a script?

Next, in "Same Skill, Different Models": you change nothing, and the skill stops working.
