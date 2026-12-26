# bodylint.py  (Lesson 4: is the body of a skill well written?)
# These checks cannot judge if the instructions are GOOD. They catch the common weak spots,
# so you spend your own reading time on the rest. Every result is a hint, not a rule.
import re

from skillkit.parser import load_skill

VAGUE = ["do good work", "be helpful", "as appropriate", "and so on", "etc.", "use your judgment", "high quality"]


def estimate_tokens(text):
    """A rough size: about 4 characters per token in English. Good enough to spot a skill that is too big."""
    return len(text) // 4


def lint(folder):
    body = load_skill(folder).body
    lower = body.lower()
    hints = []
    lines = body.count("\n") + 1 if body else 0
    if lines > 500:
        hints.append(f"The body has {lines} lines. Keep it under 500 and move detail to references/.")
    if estimate_tokens(body) > 5000:
        hints.append("The body is more than about 5000 tokens. Cut it, or move detail to references/.")
    if not re.search(r"^\s*1\.\s", body, re.M):
        hints.append("No numbered steps. Models follow a clear order better than a paragraph.")
    if "gotcha" not in lower:
        hints.append("No Gotchas section. Add the mistakes a model makes without being told.")
    if "```" not in body and not re.search(r"^( {4}|\t)\S", body, re.M):
        hints.append("No example of the output format. Show the shape you want.")
    for phrase in VAGUE:
        if phrase in lower:
            hints.append(f"Vague phrase: '{phrase}'. Say exactly what you mean.")
    return hints
