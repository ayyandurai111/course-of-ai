# tools/progress.py: a slow tool that REPORTS PROGRESS while it works, so a screen does not look frozen.
from pathlib import Path

from langchain.tools import tool

from mylc import config


def count_words(text: str) -> int:
    return len(text.split())


@tool
def scan_workspace() -> str:
    """Count the words in every .md, .txt and .py file of the workspace folder and report the total.
    Use this when the user asks how big the workspace is."""
    try:
        from langgraph.config import get_stream_writer

        writer = get_stream_writer()  # sends a message to the 'custom' stream
    except Exception:  # outside a streaming run there is no writer: just stay quiet
        def writer(_message):
            return None

    total, lines = 0, []
    for path in sorted(Path(config.WORKSPACE).rglob("*")):
        if path.is_file() and path.suffix in {".md", ".txt", ".py"}:
            words = count_words(path.read_text(encoding="utf-8", errors="replace"))
            total += words
            lines.append(f"{path.name}: {words}")
            writer(f"scanned {path.name} ({words} words)")
    return "\n".join(lines) + f"\nTotal: {total} words"
