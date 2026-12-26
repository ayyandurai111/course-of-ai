# sandbox_child.py  (Lesson 4: the room the model's code runs in)
# This file is started by sandbox.py as a SEPARATE program. It never imports the rest of the project,
# so it never sees your settings, your key or your data. It only knows what the parent sends it.
#
# Talking rules (one JSON message per line):
#   parent -> child (first line):  {"code": "...", "tools": ["list_orders", ...], "memory_mb": 256, "max_output": 4000}
#   child -> parent:               {"call": "list_orders", "args": [...], "kwargs": {...}}   (the code used a tool)
#   parent -> child:               {"ok": true, "value": ...}  or  {"ok": false, "error": "..."}
#   child -> parent (at the end):  {"done": true, "output": "what the code printed"}
import builtins
import contextlib
import io
import json
import sys

# Load the allowed modules NOW, before the code runs, so the code never has to read a file to import them.
import collections, datetime, math, re, statistics  # noqa: E401,F401

SAFE_NAMES = [
    "abs", "all", "any", "bool", "dict", "enumerate", "filter", "float", "int", "isinstance", "len", "list",
    "map", "max", "min", "print", "range", "reversed", "round", "set", "sorted", "str", "sum", "tuple", "zip",
    "repr", "next", "iter", "pow", "divmod", "Exception", "ValueError", "KeyError", "TypeError",
]
SAFE_MODULES = {"json", "math", "statistics", "collections", "re", "datetime"}

# Layer 4: the interpreter itself reports risky actions. A hook cannot be removed by the code it watches.
BLOCKED = ("open", "socket.", "subprocess.", "os.system", "os.exec", "os.spawn", "os.fork", "os.posix_spawn",
           "os.remove", "os.rename", "os.mkdir", "os.rmdir", "os.putenv", "shutil.", "ctypes.", "pty.")


def audit(event, args):
    if event.startswith(BLOCKED):
        raise RuntimeError(f"blocked: the sandbox does not allow '{event}'")


class ToolError(Exception):
    pass


def main():
    real_out = sys.stdout
    init = json.loads(sys.stdin.readline())

    try:  # Layer 3: a memory limit. Not every system supports it (Windows does not), so it is best effort.
        import resource
        limit = int(init["memory_mb"]) * 1024 * 1024
        resource.setrlimit(resource.RLIMIT_AS, (limit, limit))
    except Exception:
        pass

    def send(message):
        real_out.write(json.dumps(message) + "\n")
        real_out.flush()

    def make_tool(name):
        def tool(*args, **kwargs):
            send({"call": name, "args": list(args), "kwargs": kwargs})
            reply = json.loads(sys.stdin.readline())
            if not reply["ok"]:
                raise ToolError(reply["error"])
            return reply["value"]
        tool.__name__ = name
        return tool

    def safe_import(name, *args, **kwargs):
        if name.split(".")[0] not in SAFE_MODULES:
            raise ImportError(f"'{name}' is not allowed here. You may import: {', '.join(sorted(SAFE_MODULES))}")
        return builtins.__import__(name, *args, **kwargs)

    allowed = {n: getattr(builtins, n) for n in SAFE_NAMES if hasattr(builtins, n)}
    allowed["__import__"] = safe_import
    allowed["__build_class__"] = builtins.__build_class__
    namespace = {"__builtins__": allowed, "__name__": "model_code"}
    for name in init["tools"]:
        namespace[name] = make_tool(name)

    code = compile(init["code"], "<model code>", "exec")
    sys.addaudithook(audit)  # from here on, files, network and new programs are blocked

    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(code, namespace)
    except BaseException as e:  # the model gets the error, so it can fix its code
        out.write(f"\nError: {type(e).__name__}: {e}")
    text = out.getvalue()
    cap = int(init["max_output"])
    if len(text) > cap:
        text = text[:cap] + f"\n... (cut: {len(text) - cap} more characters)"
    send({"done": True, "output": text or "(the code printed nothing: use print() to see a result)"})


main()
