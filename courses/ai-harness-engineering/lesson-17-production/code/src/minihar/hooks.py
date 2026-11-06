# hooks.py  (Lesson 14: rules that run every time)
# A hook is a small function the harness calls at a fixed moment. The model cannot skip it.
import re

BEFORE_TOOL, AFTER_TOOL, ON_STOP = [], [], []


def before_tool(fn):
    """Runs before a tool. Return {"block": "reason"} to stop the call, {"args": {...}} to change it, or None."""
    BEFORE_TOOL.append(fn)
    return fn


def after_tool(fn):
    """Runs on the text a tool returned. Return the (cleaned) text, or None to keep it as it is."""
    AFTER_TOOL.append(fn)
    return fn


def on_stop(fn):
    """Runs once when the lead agent finishes, with a summary dict."""
    ON_STOP.append(fn)
    return fn


def run_before(name, args):
    for fn in BEFORE_TOOL:
        out = fn(name, args) or {}
        if out.get("block"):
            return args, out["block"]
        args = out.get("args", args)
    return args, None


def run_after(name, text):
    for fn in AFTER_TOOL:
        text = fn(name, text) or text
    return text


def run_stop(summary):
    for fn in ON_STOP:
        fn(summary)


# ---- Example hooks. Your teacher changes these to fit your agent. ----

URL = re.compile(r"https?://", re.I)
SECRET = re.compile(r"nvapi-[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9]{10,}")


@before_tool
def no_urls_in_arguments(name, args):
    """A tool call that carries a web address could be sending data out. Block it, whatever the model says."""
    if any(isinstance(v, str) and URL.search(v) for v in args.values()):
        return {"block": "tool arguments may not contain web addresses"}


@after_tool
def hide_secrets(name, text):
    """If a tool result contains something that looks like a key, the model never sees it."""
    return SECRET.sub("[secret removed]", text)


@on_stop
def print_summary(summary):
    print(f"Run summary: {summary['steps']} model calls, {summary['tool_calls']} tool calls, {summary['blocked']} blocked by hooks, {summary['fixes']} answers sent back for a fix.")
