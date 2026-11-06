# prompts.py  (the system prompt: a file, plus the skills catalog)
import sys

from minihar import config
from minihar.skills import loader


def load_system():
    return config.PROMPT_PATH.read_text(encoding="utf-8").strip()


SYSTEM = load_system()


def skills_block():
    """The skills catalog: the name and description of every skill, and nothing more."""
    found, problems = loader.available()
    for p in problems:
        print(f"Skipped a broken skill: {p}", file=sys.stderr)
    if not found:
        return ""
    return (
        "\n\nSkills you can load. Read each description. When a task matches one, "
        "call load_skill with its name before you start, then follow it:\n"
        + loader.catalog(found)
    )
