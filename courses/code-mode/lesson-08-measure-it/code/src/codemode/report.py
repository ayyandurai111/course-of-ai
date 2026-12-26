# report.py  (Lesson 8: turn the numbers into a table you can read)
import csv
from collections import defaultdict

COLUMNS = ["task", "mode", "correct", "rounds", "tool_calls", "tokens_sent", "tokens_written", "seconds"]


def save_csv(rows, path):
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(rows)


def table(rows):
    """Plain text table: one line per run."""
    widths = {c: max(len(c), *(len(str(r[c])) for r in rows)) for c in COLUMNS}
    line = lambda r: "  ".join(str(r[c]).ljust(widths[c]) for c in COLUMNS)  # noqa: E731
    return "\n".join([line({c: c for c in COLUMNS}), *(line(r) for r in rows)])


def summary(rows):
    """Add up each mode: how many runs were right, and the average cost of a run."""
    by_mode = defaultdict(list)
    for r in rows:
        by_mode[r["mode"]].append(r)
    lines = []
    for mode, rs in by_mode.items():
        n = len(rs)
        right = sum(1 for r in rs if r["correct"] == "yes")
        sent = sum(int(r["tokens_sent"]) for r in rs) / n
        secs = sum(float(r["seconds"]) for r in rs) / n
        lines.append(f"{mode:7s} right {right} of {n} | average tokens sent {sent:,.0f} | average time {secs:.1f}s")
    return "\n".join(lines)
