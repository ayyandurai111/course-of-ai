# runner.py  (Lesson 3: run the model's code)
# WARNING: this runs the code inside YOUR OWN process. We only hide the dangerous built-in names.
# That is fine for learning on your own computer, but it is not a real safety wall.
# Lesson 4 moves the code into its own process with limits.
import builtins
import contextlib
import io
import traceback

SAFE_NAMES = [
    "abs", "all", "any", "bool", "dict", "enumerate", "filter", "float", "int", "isinstance", "len", "list",
    "map", "max", "min", "print", "range", "reversed", "round", "set", "sorted", "str", "sum", "tuple", "zip",
    "repr", "next", "iter", "pow", "divmod", "Exception", "ValueError", "KeyError", "TypeError",
]
SAFE_MODULES = {"json", "math", "statistics", "collections", "re", "datetime"}
MAX_OUTPUT = 4000  # characters the model may see from one run


def _safe_import(name, *args, **kwargs):
    if name.split(".")[0] not in SAFE_MODULES:
        raise ImportError(f"'{name}' is not allowed here. You may import: {', '.join(sorted(SAFE_MODULES))}")
    return builtins.__import__(name, *args, **kwargs)


def run_code(code, functions):
    """Run Python code. `functions` are the tools the code may call. Returns what the code printed."""
    allowed = {n: getattr(builtins, n) for n in SAFE_NAMES if hasattr(builtins, n)}
    allowed["__import__"] = _safe_import
    allowed["__build_class__"] = builtins.__build_class__  # lets the code define a class
    namespace = {"__builtins__": allowed, "__name__": "model_code", **functions}
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(code, "<model code>", "exec"), namespace)
    except Exception:
        # The model gets the last line of the error, so it can fix its own code.
        out.write("\nError: " + traceback.format_exc(limit=0).strip().splitlines()[-1])
    text = out.getvalue()
    if len(text) > MAX_OUTPUT:
        text = text[:MAX_OUTPUT] + f"\n... (cut: {len(text) - MAX_OUTPUT} more characters)"
    return text or "(the code printed nothing: use print() to see a result)"
