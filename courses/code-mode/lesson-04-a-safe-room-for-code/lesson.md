# Lesson 4: A Safe Room for Code

Goal: Run untrusted code only in a sandbox, with limits.

Format: question-led

## Problem
Teacher note: Tell it calmly. Question: "What would you put between that code and your computer?" Hint: what should the code be unable to reach? Answer: any guess is fine.

An agent runs model-written code on a laptop. The laptop has a `.env` file with an API key. A customer note the agent reads holds a line that looks like an instruction, and the model writes code that goes looking for secrets.

What would you put between that code and your computer?

## Concept
Teacher note: Link to their guess. Question: "Where should the shop tools and keys be? A) inside the sandbox B) outside, in your program C) in the model's prompt D) in the printed output". Hint: the sandbox should have no power. Second question if wrong: "What stops a loop that never ends? A) a docstring B) a rule in the prompt C) a time limit D) an empty folder" (C). Answer: B.

Model-written code is **untrusted**, so it runs only in a sandbox, in layers: a check that refuses imports and dots before anything runs, very few built-in names, a separate process, an empty environment and folder, and time and memory limits.

Your tools stay **outside**. The code can only ask for them; your program runs them and keeps the keys.

This small sandbox is for learning. For code that may be hostile, use a container or a virtual machine.

## Code
Teacher note: Show the code, not the output. Question: "Which of the four strings will do what it asks?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: the third one tries to reach other things through a dot. Answer: only the first. The second has no open, the check refuses the third, the time limit stops the fourth.

Every string below is treated as untrusted and runs only inside `sandbox`.

```python
import os, subprocess, sys, tempfile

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

print(sandbox("print(2 + 3)"))
print(sandbox("print(open('.env'))"))
print(sandbox("print(print.__self__)"))
print(sandbox("while True: pass"))
```

Expected output:

```text
5
NameError name 'open' is not defined
refused: Attribute
stopped: ran too long
```

## Break
Teacher note: The learner writes the limit. Question: "How will you cut long output, and still say that you cut it?" Hint: keep the first 200 characters. Answer: return output[:200] + " (cut)" if len(output) > 200 else output.

Second problem: code can also flood the model with output, which fills the conversation again. Add this below your code and run it:

```python
def capped(output):
    return output

flood = sandbox("print('x' * 100000)")
print(len(capped(flood)), "characters reach the model")
```

Expected output:

```text
100000 characters reach the model
```

Write 1 to 3 lines in `capped` so that at most 200 characters, plus a short note, reach the model.

## Wrap
Teacher note: Question: "In one line: why more than one layer in the sandbox?" Hint: what if one check had a mistake in it? Answer: any single wall can have a hole, so another layer must still hold.

This sandbox allows only a tiny part of Python, and its memory limit works on Linux only. For real untrusted code, use a container or a virtual machine.

In one line, why does a sandbox need more than one layer?

Next, in "Tools as a Typed API": the manual and the function disagree.
