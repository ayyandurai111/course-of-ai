# sandbox.py  (Lesson 7: the time limit counts the CODE's time, not the time a person takes to approve)
# Layers, from the outside in:
#   1. A separate program (sandbox_child.py). It cannot touch the variables of this program.
#   2. An empty environment and an empty temp folder. Your API key is not in the child's world.
#   3. A time limit, a memory limit, a limit on tool calls and a limit on output size.
#   4. Inside the child: only a short list of built-in names, only a few modules, and an audit hook
#      that blocks files, network and new programs.
# The tools do NOT run in the child. The child only asks, and this file runs the tool and sends back the answer.
import json
import os
import queue
import subprocess
import sys
import tempfile
import threading
import time
from dataclasses import dataclass
from pathlib import Path

CHILD = Path(__file__).with_name("sandbox_child.py")
MAX_OUTPUT = 4000  # characters the model may see from one run


@dataclass
class Result:
    output: str      # what the model gets to read
    tool_calls: int  # how many tools the code used
    ok: bool         # False when we had to stop the code (timeout, crash)


def safe_env():
    """The child gets (almost) nothing from your environment. Python itself needs nothing on Linux and macOS."""
    keep = ["SYSTEMROOT"] if os.name == "nt" else []
    return {k: os.environ[k] for k in keep if k in os.environ}


def _reader(stream, lines):
    for line in stream:
        lines.put(line)
    lines.put(None)  # the child closed its end


def run(code, functions, timeout=10, max_calls=50, memory_mb=256):
    """Run model-written code. `functions` maps a tool name to a Python function that runs HERE, in the parent."""
    calls = 0
    with tempfile.TemporaryDirectory() as workdir:
        proc = subprocess.Popen(
            [sys.executable, "-I", str(CHILD)],  # -I: isolated mode, ignores PYTHON* settings and your user packages
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            text=True, env=safe_env(), cwd=workdir,
        )
        lines = queue.Queue()
        threading.Thread(target=_reader, args=(proc.stdout, lines), daemon=True).start()

        def send(message):
            proc.stdin.write(json.dumps(message) + "\n")
            proc.stdin.flush()

        try:
            send({"code": code, "tools": sorted(functions), "memory_mb": memory_mb, "max_output": MAX_OUTPUT})
            deadline = time.time() + timeout
            while True:
                left = deadline - time.time()
                if left <= 0:
                    return Result(f"Error: the code ran for more than {timeout} seconds and was stopped.", calls, False)
                try:
                    line = lines.get(timeout=left)
                except queue.Empty:
                    continue
                if line is None:
                    return Result("Error: the code stopped unexpectedly (for example, it used too much memory).", calls, False)
                message = json.loads(line)
                if message.get("done"):
                    return Result(message["output"], calls, True)

                asked_at = time.time()
                calls += 1  # the code asked for a tool
                if calls > max_calls:
                    send({"ok": False, "error": f"Too many tool calls (the limit is {max_calls}). Do more work per call."})
                    continue
                try:
                    value = functions[message["call"]](*message["args"], **message["kwargs"])
                    send({"ok": True, "value": json.loads(json.dumps(value))})
                except Exception as e:  # a tool error goes back into the code as an error it can catch
                    send({"ok": False, "error": str(e)})
                deadline += time.time() - asked_at  # the clock does not run while a tool (or a person) works
        except (BrokenPipeError, OSError):
            return Result("Error: the code stopped unexpectedly.", calls, False)
        finally:
            if proc.poll() is None:
                proc.kill()
            proc.wait()
            for pipe in (proc.stdin, proc.stdout):
                try:
                    pipe.close()
                except OSError:
                    pass
