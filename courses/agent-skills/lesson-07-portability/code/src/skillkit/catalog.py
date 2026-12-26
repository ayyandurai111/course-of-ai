# catalog.py  (Lesson 3: the short list the model sees at the start)
# At the start, the model sees only the NAME and DESCRIPTION of every skill. Nothing else.
# This is level 1 of "progressive disclosure": it costs a few lines per skill, however long the skill is.
from pathlib import Path

from skillkit import config
from skillkit.parser import ParseError, load_skill
from skillkit.validate import check, has_errors


def discover(*folders):
    """Find every skill folder inside the given folders. Skills with errors are skipped, and reported."""
    folders = folders or (config.SKILLS_DIR,)
    skills, skipped = [], []
    for root in folders:
        for sub in sorted(Path(root).iterdir()) if Path(root).is_dir() else []:
            if not (sub / "SKILL.md").is_file():
                continue
            if has_errors(check(sub)):
                skipped.append(sub.name)
                continue
            try:
                skills.append(load_skill(sub))
            except ParseError:
                skipped.append(sub.name)
    return skills, skipped


def catalog_text(skills):
    """The text we put in the prompt: one line of name and description per skill."""
    rows = [
        f"<skill><name>{s.meta['name']}</name><description>{s.meta['description']}</description></skill>"
        for s in skills
    ]
    return "<available_skills>\n" + "\n".join(rows) + "\n</available_skills>"
