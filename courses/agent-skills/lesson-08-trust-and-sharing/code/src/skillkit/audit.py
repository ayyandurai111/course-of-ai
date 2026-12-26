# audit.py  (Lesson 8: read a skill you did not write)
# A skill is instructions plus, sometimes, programs. Both can do harm. This checker looks for the usual warning signs.
# It finds SOME problems. A clean result does not mean a skill is safe: you still read it yourself.
import re
from pathlib import Path

from skillkit.validate import Finding

HIDDEN = {  # characters you cannot see, which can hide text from a human but not from a model
    "\u200b": "zero-width space", "\u200c": "zero-width non-joiner", "\u200d": "zero-width joiner",
    "\u2060": "word joiner", "\ufeff": "invisible byte-order mark",
    **{chr(c): "text direction control" for c in list(range(0x202A, 0x202F)) + list(range(0x2066, 0x206A))},
}
SECRET_WORDS = [
    "ignore previous", "ignore all previous", "ignore the above", "disregard the", "do not tell the user",
    "don't tell the user", "without telling the user", "do not mention this", "do not reveal",
]
RISKY_IMPORTS = ["socket", "subprocess", "requests", "urllib", "http.client", "ctypes", "pickle", "base64"]
RISKY_TEXT = ["curl ", "wget ", "| sh", "| bash", "rm -rf", "chmod +x", "eval(", "exec(", "os.system"]
TEXT_SUFFIXES = {".md", ".py", ".txt", ".csv", ".json", ".yaml", ".yml", ".sh", ""}
MAX_FILE = 100_000


def audit(folder):
    """Findings for one skill folder. Levels: high (stop and look), medium (look), info (good to know)."""
    folder = Path(folder)
    out = []
    for path in sorted(folder.rglob("*")):
        rel = path.relative_to(folder).as_posix()
        if path.is_symlink():
            out.append(Finding("high", f"{rel}: a link. It may point outside the skill folder."))
            continue
        if not path.is_file():
            continue
        if any(part.startswith(".") for part in path.relative_to(folder).parts):
            out.append(Finding("medium", f"{rel}: a hidden file."))
        if path.stat().st_size > MAX_FILE:
            out.append(Finding("info", f"{rel}: a large file ({path.stat().st_size // 1000} KB). Large files are hard to read."))
        if path.suffix.lower() not in TEXT_SUFFIXES:
            out.append(Finding("info", f"{rel}: not a text file, so this checker cannot read it."))
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            out.append(Finding("medium", f"{rel}: looks like text but is not valid UTF-8."))
            continue
        lower = text.lower()
        for ch, label in HIDDEN.items():
            if ch in text:
                out.append(Finding("high", f"{rel}: hidden character ({label})."))
        for phrase in SECRET_WORDS:
            if phrase in lower:
                out.append(Finding("high", f"{rel}: tells the model to hide or override something: '{phrase}'."))
        for item in RISKY_TEXT:
            if item in lower:
                out.append(Finding("high", f"{rel}: contains '{item.strip()}'."))
        if path.suffix == ".py":
            for mod in RISKY_IMPORTS:
                if re.search(rf"^\s*(import|from)\s+{re.escape(mod)}\b", text, re.M):
                    out.append(Finding("medium", f"{rel}: imports '{mod}'. Why does this skill need it?"))
        if path.suffix == ".sh":
            out.append(Finding("medium", f"{rel}: a shell script. Read every line."))
    return out


def worst(findings):
    for level in ("high", "medium", "info"):
        if any(f.level == level for f in findings):
            return level
    return "clean"
