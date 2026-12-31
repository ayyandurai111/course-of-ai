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
