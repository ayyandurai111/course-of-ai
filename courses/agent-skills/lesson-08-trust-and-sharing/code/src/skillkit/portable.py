# portable.py  (Lesson 7: will this skill work somewhere else?)
# We look at what a skill needs, what it says it needs, and what happens when a need is missing.
# Like the other checks, these are hints. They find the common problems, not all of them.
import re

from skillkit.capabilities import Capabilities
from skillkit.parser import load_skill
from skillkit.validate import Finding

FALLBACK_WORDS = ("by hand", "if you cannot run", "if scripts cannot", "if you can't run", "if the script cannot", "without the script", "if no script")
# Names of tools that exist in only SOME agents. A skill that names them may confuse the others.
CLIENT_TOOLS = ["Bash(", "WebFetch", "AskUserQuestion", "TodoWrite", "NotebookEdit"]


def needs(skill):
    """The abilities the skill seems to need: a set of 'read_files', 'run_scripts', 'mcp'."""
    body = skill.body.lower()
    found = set()
    if any((skill.folder / d).is_dir() for d in ("references", "assets")) or "references/" in body or "assets/" in body:
        found.add("read_files")
    if (skill.folder / "scripts").is_dir() or "scripts/" in body:
        found.add("run_scripts")
    if "mcp" in body or "mcp" in str(skill.meta.get("compatibility", "")).lower():
        found.add("mcp")
    return found


def has_fallback(skill):
    text = skill.body.lower()
    return any(w in text for w in FALLBACK_WORDS)


def report(folder):
    """Findings about how portable one skill is."""
    skill = load_skill(folder)
    out = []
    comp = str(skill.meta.get("compatibility", "")).lower()
    need = needs(skill)
    if "run_scripts" in need and not ("script" in comp or "python" in comp):
        out.append(Finding("warn", "the skill runs scripts, but 'compatibility' does not say so"))
    if "mcp" in need and "mcp" not in comp:
        out.append(Finding("warn", "the skill mentions MCP, but 'compatibility' does not say which server it needs"))
    if "run_scripts" in need and not has_fallback(skill):
        out.append(Finding("warn", "no fallback: say what to do when scripts cannot run (for example 'add the numbers by hand')"))
    for name in CLIENT_TOOLS:
        if name.lower() in skill.body.lower():
            out.append(Finding("warn", f"the body names '{name}', a tool that only some agents have. Describe the action instead."))
    if re.search(r"(/Users/|/home/|[A-Z]:\\)", skill.body):
        out.append(Finding("warn", "the body has a path from one computer. Use paths inside the skill folder."))
    if "allowed-tools" in skill.meta:
        out.append(Finding("info", "allowed-tools is experimental and agents treat it differently. Do not rely on it."))
    return out


def fit(folder, caps):
    """What will happen to this skill in an agent with these capabilities? A list of plain sentences."""
    skill = load_skill(folder)
    problems = []
    for ability, label in (("read_files", "read its files"), ("run_scripts", "run its scripts"), ("mcp", "use an MCP server")):
        if ability in needs(skill) and not getattr(caps, ability):
            if ability == "run_scripts" and has_fallback(skill):
                problems.append(f"degrades: the agent cannot {label}, but the skill has a fallback.")
            else:
                problems.append(f"will fail: the agent cannot {label}, and the skill has no fallback.")
    return problems
