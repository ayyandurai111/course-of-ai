# tools/files.py  (Lesson 10: a fence around the files)
import os

from minihar import config
from minihar.safety.fence import safe_path

MAX_CHARS = 5000


def list_files(path):
    full = safe_path(path)
    if not os.path.isdir(full):
        raise ValueError(f"'{path}' is not a folder. Use '.' for the workspace folder.")
    names = sorted(os.listdir(full))
    lines = [n + "/" if os.path.isdir(os.path.join(full, n)) else n for n in names]
    return "\n".join(lines) or "(empty folder)"


def read_file(path):
    full = safe_path(path)
    if not os.path.isfile(full):
        folder = os.path.dirname(path) or "."
        folder_full = safe_path(folder)
        if os.path.isdir(folder_full):
            names = ", ".join(sorted(os.listdir(folder_full)))
            raise ValueError(f"No file at '{path}'. Files in '{folder}': {names}")
        raise ValueError(
            f"No file at '{path}', and the folder '{folder}' does not exist. "
            "Use list_files to look around."
        )
    with open(full, encoding="utf-8", errors="replace") as f:
        text = f.read()
    if len(text) > MAX_CHARS:
        left = len(text) - MAX_CHARS
        return text[:MAX_CHARS] + f"\n[Cut off: {left} more characters. Use search_text to find a specific part.]"
    return text


def search_text(text, path="."):
    start = safe_path(path)
    matches = []
    for root, dirs, files in os.walk(start):
        dirs[:] = [d for d in dirs if not d.startswith(".")]
        for name in files:
            if not name.endswith((".py", ".md", ".txt")):
                continue
            full = os.path.join(root, name)
            if os.path.islink(full):
                continue
            try:
                with open(full, encoding="utf-8") as f:
                    for number, line in enumerate(f, 1):
                        if text in line:
                            shown = os.path.relpath(full, os.path.realpath(config.WORKSPACE))
                            matches.append(f"{shown}:{number}: {line.strip()}")
            except (UnicodeDecodeError, OSError):
                continue
    if not matches:
        return f"No matches for '{text}' in '{path}'."
    shown = matches[:20]
    extra = len(matches) - len(shown)
    note = f"\n[{extra} more matches not shown. Use more specific text.]" if extra else ""
    return "\n".join(shown) + note
