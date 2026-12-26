# validate.py  (Lesson 2: check a skill against the open format)
# Rules come from the Agent Skills specification (agentskills.io). Specs change, so when you build something
# real, read the current version. Every finding is either an "error" (the skill is broken) or a "warn" (it works, but it is weak).
import re
from dataclasses import dataclass

from skillkit.parser import ParseError, load_skill

KNOWN_FIELDS = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
NAME_RULE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")  # lowercase letters, digits, single hyphens, none at the ends
MAX_NAME, MAX_DESCRIPTION, MAX_COMPATIBILITY, MAX_BODY_LINES = 64, 1024, 500, 500


@dataclass
class Finding:
    level: str   # "error" or "warn"
    message: str

    def __str__(self):
        return f"{self.level.upper():5s} {self.message}"


def check(folder):
    """Return a list of Findings for one skill folder. An empty list means the skill looks good."""
    out = []
    try:
        skill = load_skill(folder)
    except ParseError as e:
        return [Finding("error", str(e))]

    meta = skill.meta
    name = meta.get("name", "")
    if not name:
        out.append(Finding("error", "name is missing"))
    else:
        if not isinstance(name, str):
            out.append(Finding("error", "name must be text"))
        else:
            if len(name) > MAX_NAME:
                out.append(Finding("error", f"name is {len(name)} characters; the limit is {MAX_NAME}"))
            if not NAME_RULE.match(name):
                out.append(Finding("error", "name may use only lowercase letters, digits and single hyphens, and may not start or end with a hyphen"))
            if name != skill.folder.name:
                out.append(Finding("error", f"name '{name}' must match the folder name '{skill.folder.name}'"))

    desc = meta.get("description", "")
    if not desc:
        out.append(Finding("error", "description is missing"))
    elif not isinstance(desc, str):
        out.append(Finding("error", "description must be text"))
    else:
        if len(desc) > MAX_DESCRIPTION:
            out.append(Finding("error", f"description is {len(desc)} characters; the limit is {MAX_DESCRIPTION}"))
        if len(desc) < 40:
            out.append(Finding("warn", "description is very short: say what the skill does AND when to use it"))
        if "use " not in desc.lower() and "when" not in desc.lower():
            out.append(Finding("warn", "description does not say when to use the skill"))

    comp = meta.get("compatibility")
    if comp is not None and (not isinstance(comp, str) or len(comp) > MAX_COMPATIBILITY):
        out.append(Finding("error", f"compatibility must be text of at most {MAX_COMPATIBILITY} characters"))

    tools = meta.get("allowed-tools")
    if tools is not None and not isinstance(tools, str):
        out.append(Finding("error", "allowed-tools must be ONE text value with spaces between tools, not a list"))

    if "metadata" in meta and not isinstance(meta["metadata"], dict):
        out.append(Finding("error", "metadata must be a small map of keys and values"))

    for key in meta:
        if key not in KNOWN_FIELDS:
            out.append(Finding("warn", f"'{key}' is not in the open format; some tools ignore it and some may refuse the skill"))

    lines = skill.body.count("\n") + 1 if skill.body else 0
    if lines == 0:
        out.append(Finding("warn", "the body is empty: the skill has no instructions"))
    elif lines > MAX_BODY_LINES:
        out.append(Finding("warn", f"the body has {lines} lines; keep it under {MAX_BODY_LINES} and move detail to references/"))
    return out


def has_errors(findings):
    return any(f.level == "error" for f in findings)
