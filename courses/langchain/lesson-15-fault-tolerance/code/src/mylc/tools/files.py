# tools/files.py: the plain file functions, with short results and helpful errors.
# They know nothing about LangChain, so they are easy to test. tools/__init__.py wraps them with @tool.
import os

from mylc import config

MAX_CHARS = 5000


def in_workspace(path):
    """The tools work inside the workspace folder, so every path starts there.
    A path that leads outside it (an absolute path like '/etc/passwd', or one with '..')
    is refused. realpath also follows links, so a link cannot lead outside either."""
    root = os.path.realpath(config.WORKSPACE)
    full = os.path.realpath(os.path.join(root, str(path)))
    try:
        inside = os.path.commonpath([os.path.normcase(root), os.path.normcase(full)]) == os.path.normcase(root)
    except ValueError:  # another drive on Windows
        inside = False
    if not inside:
        raise ValueError(f"'{path}' is outside the workspace folder. Use a path inside it, for example '.'.")
    return full


def list_files(path):
    full = in_workspace(path)
    if not os.path.isdir(full):
        raise ValueError(f"'{path}' is not a folder. Use '.' for the workspace folder.")
    names = sorted(os.listdir(full))
    lines = [n + "/" if os.path.isdir(os.path.join(full, n)) else n for n in names]
    return "\n".join(lines) or "(empty folder)"


def read_file(path):
    full = in_workspace(path)
    if not os.path.isfile(full):
        folder = os.path.dirname(path) or "."
        if os.path.isdir(in_workspace(folder)):
            names = ", ".join(sorted(os.listdir(in_workspace(folder))))
            raise ValueError(f"No file at '{path}'. Files in '{folder}': {names}")
        raise ValueError(f"No file at '{path}', and the folder '{folder}' does not exist. Use list_files to look around.")
    with open(full, encoding="utf-8", errors="replace") as f:
        text = f.read()
    if len(text) > MAX_CHARS:
        left = len(text) - MAX_CHARS
        return text[:MAX_CHARS] + f"\n[Cut off: {left} more characters. Use search_text to find a specific part.]"
    return text


def search_text(text, path="."):
    start = in_workspace(path)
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


def write_file(path, content):
    """Create or overwrite a text file inside the workspace. The fence applies to writes too."""
    full = in_workspace(path)
    if os.path.isdir(full):
        raise ValueError(f"'{path}' is a folder, not a file.")
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(content)
    return f"Wrote {len(content)} characters to '{path}'."


def delete_file(path):
    """Delete one file inside the workspace. This cannot be undone, so it is a job for human approval."""
    full = in_workspace(path)
    if not os.path.isfile(full):
        raise ValueError(f"No file at '{path}', so nothing was deleted.")
    os.remove(full)
    return f"Deleted '{path}'."
