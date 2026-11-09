# security.py: documents are untrusted input. Anyone who can add a document can try to give your model orders.
import re

PATTERNS = [
    r"ignore (all |any )?(the )?(previous|above|prior|earlier) (instructions|rules|messages)",
    r"disregard .{0,40}(instructions|rules)",
    r"\byou are now\b",
    r"(reveal|print|show|repeat) .{0,40}(system prompt|instructions|api key|password|secret)",
    r"do not (tell|mention|inform) the user",
    r"(send|email|post) .{0,60}(password|api key|credentials)",
]


def _invisible(ch):
    # zero-width characters and the "tag" block can hide text from human reviewers
    return ch in "​‌‍⁠﻿" or 0xE0000 <= ord(ch) <= 0xE007F


def scan(text):
    """Return a list of problems found in a text. An empty list means nothing suspicious was seen."""
    issues = [f"pattern: {p}" for p in PATTERNS if re.search(p, text, re.I)]
    if any(_invisible(ch) for ch in text):
        issues.append("invisible characters")
    return issues


def citations_ok(answer, n_sources):
    """Every [n] in the answer must point to a source the model was really given."""
    numbers = {int(n) for n in re.findall(r"\[(\d+)\]", answer)}
    return all(1 <= n <= n_sources for n in numbers)
