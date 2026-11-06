# verify.py  (Lesson 15: check the answer before you hand it over)
# A cheap check made of plain code. It catches one common failure: an answer that names files the agent never saw.
import json
import os
import re

FILE = re.compile(r"[\w./-]+\.(?:py|md|txt|json|toml|yaml|yml|js|ts|csv|html|css|sh|cfg|ini)\b")


def seen_files(messages):
    """Every file name that appeared in a tool call or in a tool result during this run."""
    seen = set()
    for m in messages:
        if m["role"] == "assistant":
            for call in m.get("tool_calls", []):
                try:
                    args = json.loads(call["function"]["arguments"] or "{}")
                except json.JSONDecodeError:
                    continue
                for value in args.values():
                    if isinstance(value, str):
                        seen.add(os.path.basename(value))
                        seen |= {os.path.basename(f) for f in FILE.findall(value)}
        elif m["role"] == "tool":
            seen |= {os.path.basename(f) for f in FILE.findall(m["content"])}
    return seen


def check(answer, messages):
    """Return a list of problems. An empty list means the answer passed."""
    named = {os.path.basename(f) for f in FILE.findall(answer)}
    unseen = sorted(named - seen_files(messages))
    return [f"you named '{f}', but no tool call or result in this run ever showed that file" for f in unseen]


def feedback(problems):
    """The message we send back to the agent. It says what is wrong and what to do about it."""
    return (
        "Check before you answer. Problems found:\n- "
        + "\n- ".join(problems)
        + "\nLook at the real files with your tools, or remove those claims. Then answer again."
    )
