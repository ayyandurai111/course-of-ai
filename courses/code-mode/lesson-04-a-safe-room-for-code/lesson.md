# Lesson 4: A Safe Room for Code

Goal: Run untrusted code only in a sandbox, with limits.

Format: question-led

## Problem
Teacher note: Tell it calmly. Question: "What would you put between that code and your computer? A) a polite rule in the prompt B) a closed room where the code can reach very little C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; B is the idea we build.

An agent runs model-written code on a laptop. The laptop has a `.env` file with an API key. A customer note the agent reads holds a line that looks like an instruction, and the model writes code that goes looking for secrets.

What would you put between that code and your computer?

## Concept
Teacher note: Link to their guess. Question: "Where should the shop tools and keys be? A) inside the sandbox B) outside, in your program C) in the model's prompt". Hint: the sandbox should have no power. Second question if wrong: "What stops a loop that never ends? A) a docstring B) a rule in the prompt C) a time limit" (C). Answer: B.

A **sandbox** is a closed room for running code. Model-written code is **untrusted**, so it runs only in a sandbox, in layers: a check that refuses imports and dots before anything runs, very few built-in names, a separate process, an empty environment and folder, and time and memory limits.

    model's code -> check -> separate process, no keys, time limit -> printed text

Your tools stay **outside**. The code can only ask for them; your program runs them and keeps the keys.

This small sandbox is for learning. For code that may be hostile, use a container or a virtual machine.

### How to build it: the check, the limits and the tools
The last lesson's guard refused a few things. This one is stricter: it refuses everything that is not on a list.

**The list.** `ALLOWED` holds node classes from `ast`: a plain line (`Expr`), a variable being set or read (`Assign`, `Name`, `Store`, `Load`), a value (`Constant`), `+` and `*`, calls and loops. So there is no import, no dot and no `[ ]`. `ast.walk` visits every node, and `bad` collects those not listed. To find a node's name before you allow it:

    import ast
    print(ast.dump(ast.parse("x = 2 - 1"), indent=2))   # shows Sub

**The limits.**

- `tempfile.TemporaryDirectory()` makes an empty folder, and `cwd=` starts the code there. It can still name full paths, so the syntax check matters.
- `timeout=2` ends a long run; `except subprocess.TimeoutExpired` turns that into a message.
- `env=keep` passes almost no environment variables, so no key.
- `resource.setrlimit` caps memory at about 500 MB. Windows has no `resource` module, hence the `try`.
- If the process itself crashes, `stdout` may be empty. Check `done.returncode` and `done.stderr`.

**Let the code ask for a tool.** The tool stays in your program, so the two processes talk in lines of text. Add this inside the guard, and put `get_stock` in `safe`:

    import json
    def get_stock(name):
        print("CALL " + json.dumps(["get_stock", name]), flush=True)
        return json.loads(sys.stdin.readline())

Change `sys.stdin.read()` to `json.loads(sys.stdin.readline())`, so the program arrives as one line. Your program then starts the guard with `Popen`, which lets it answer while the code runs:

    def run_with_tools(guard, code, tools, keep):
        p = subprocess.Popen([sys.executable, "-I", "-u", "-c", guard], env=keep,
            text=True, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        def send(value):
            p.stdin.write(json.dumps(value) + "\n")
            p.stdin.flush()
        def clock():
            t = threading.Timer(2, p.kill)
            t.start()
            return t

It needs `import json, subprocess, sys, threading`. The same function continues:

        send(code)
        out, calls, timer = [], 0, clock()
        for line in p.stdout:
            if not line.startswith("CALL "):
                out.append(line)
                continue
            timer.cancel()          # do not time your own tool
            calls += 1
            if calls > 20:
                p.kill()
                break

Still inside the loop, run the tool. After the loop, collect the result:

            try:
                name, arg = json.loads(line[5:])
                send(tools[name](arg))
            except Exception as e:
                send("Error: " + str(e))
            timer = clock()
        timer.cancel()
        p.wait()
        note = "stopped or crashed" if p.returncode else ""
        return "".join(out) + note

Run it with `run_with_tools(GUARD, 'print(get_stock("A"))', {"get_stock": lambda n: 7}, keep)`, and it returns `7`. Only names in `tools` run, and a 21st call stops the program. `-u` sends each printed line at once, so a killed program keeps what it printed. The code can print a fake `CALL` line, but that reaches only the same allowed tools. This is still a learning sandbox: output size has no limit.

### Go deeper (only if the learner asks)
**What can go wrong without a sandbox.** Code that runs in your program can read your files and environment variables, including API keys, use the network, delete data or never stop. The model may write such code by mistake, or because text it read told it to.

**What each layer does**
- **Syntax check:** reads the program before it runs and refuses what is not on the allowed list. An allow list is safer than a block list, because anything you forgot is refused.
- **Few built-ins:** no `open`, no `__import__`.
- **Separate process:** a crash or a loop does not take your program down.
- **Empty environment and folder:** no keys to read, no project files nearby.
- **Time and memory limits:** stop endless loops and huge lists. The memory limit in the sample works on Linux only.

**What this sample does not give you.** It is not a security boundary for hostile code. It does not block the network at the operating system level, and Python has many tricks for escaping language-level restrictions. For real use run the code in a container or a virtual machine with no network, a read-only file system, a non-root user, and limits on processor, memory and process count.

**Keep secrets outside.** When code needs a service, let it call a function that your program runs. Your program holds the key, checks the arguments and returns only the result.

**Test the walls.** Keep a list of hostile programs and run them after each change to the guard.

## Code
Teacher note: Show the code, not the output. Question: "Which gets the API key: your program, or the process that runs the model's code?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: look at what `env=keep` holds. Answer: only your program; the sandbox process is started with an almost empty environment.

A real model writes the first program. The other three are hostile strings, typed by hand, so you can see the walls work. Every string is treated as untrusted and runs only inside `sandbox`.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.
In this course, the full steps are under "Setup (once)" in lesson 2, "The Cost of One-by-One Tool Calls".

```python
import os, re, subprocess, sys, tempfile
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(task):
    reply = client.chat.completions.create(
        model=MODEL, messages=[{"role": "user", "content": task}], max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}})
    code = re.sub(r"```\w*", "", reply.choices[0].message.content).strip()
    print("model wrote:", code)
    return code

GUARD = """
import ast, sys
try:
    import resource  # a memory limit, on Linux
    resource.setrlimit(resource.RLIMIT_AS, (500_000_000, 500_000_000))
except Exception:
    pass
ALLOWED = (ast.Module, ast.Expr, ast.Assign, ast.Name, ast.Load, ast.Store,
           ast.Constant, ast.BinOp, ast.Add, ast.Mult, ast.Call, ast.For,
           ast.While, ast.Pass)
try:
    tree = ast.parse(sys.stdin.read())
    bad = [type(n).__name__ for n in ast.walk(tree) if not isinstance(n, ALLOWED)
           or isinstance(n, ast.Name) and n.id.startswith("_")]
    if bad:
        print("refused:", bad[0])
    else:
        safe = {"print": print, "range": range}
        exec(compile(tree, "model", "exec"), {"__builtins__": safe})
except Exception as e:
    print(type(e).__name__, e)
"""

def sandbox(code):
    keep = {k: os.environ[k] for k in ["SYSTEMROOT"] if k in os.environ}
    with tempfile.TemporaryDirectory() as folder:
        try:
            done = subprocess.run([sys.executable, "-I", "-c", GUARD], input=code,
                                  capture_output=True, text=True, timeout=2,
                                  env=keep, cwd=folder)
        except subprocess.TimeoutExpired:
            return "stopped: ran too long"
    return done.stdout.strip()

print(sandbox(ask("Write one line of Python that prints 2 + 3. Code only.")))
print(sandbox("print(open('.env'))"))
print(sandbox("print(print.__self__)"))
print(sandbox("while True: pass"))
```

How to read it:

- `ask` gets a program from the model as plain text; nothing has run yet.
- `GUARD` refuses any kind of syntax that is not on the `ALLOWED` list, then allows only `print` and `range`.
- `sandbox` runs that guard in a new process, in an empty folder, with almost no environment and 2 seconds.
- The last four lines send one model program and three hostile ones through the same door.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
model wrote: print(2 + 3)
5
NameError name 'open' is not defined
refused: Attribute
stopped: ran too long
```

## Wrap
Teacher note: Question: "In your own words: why more than one layer in the sandbox?" Hint: what if one check had a mistake in it? Answer: any single wall can have a hole, so another layer must still hold.

This sandbox allows only a tiny part of Python, and its memory limit works on Linux only. For real untrusted code, use a container or a virtual machine.

In your own words, why does a sandbox need more than one layer?

Next, in "Tools as a Typed API": the manual and the function disagree.
