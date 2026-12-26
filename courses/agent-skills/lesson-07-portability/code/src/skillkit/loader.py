# loader.py  (Lesson 5: the three levels, and the walls around them)
#   Level 1  catalog()        name + description of every skill      (always in the prompt)
#   Level 2  activate(name)   the body of one skill                  (only when the model asks)
#   Level 3  read_resource / run_script   files and scripts inside the skill folder   (only when the body says so)
# Skill folders can come from other people, so every file and program access is checked here.
import os
import subprocess
import sys
from pathlib import Path

from skillkit import config
from skillkit.catalog import catalog_text

MAX_FILE_CHARS = 6000
MAX_SCRIPT_OUTPUT = 2000
SCRIPT_TIMEOUT = 10


class SkillError(ValueError):
    """The message is written for the model: it says what went wrong and what to do."""


def _safe_env():
    keep = ["SYSTEMROOT"] if os.name == "nt" else []
    return {k: os.environ[k] for k in keep if k in os.environ}  # no API key, no secrets


class SkillLibrary:
    def __init__(self, skills):
        self.skills = {s.meta["name"]: s for s in skills}

    def _get(self, name):
        if name not in self.skills:
            raise SkillError(f"There is no skill named '{name}'. Skills: {', '.join(sorted(self.skills))}.")
        return self.skills[name]

    # Level 1
    def catalog(self):
        return catalog_text(list(self.skills.values()))

    # Level 2
    def activate(self, name):
        skill = self._get(name)
        files = sorted(
            str(p.relative_to(skill.folder)).replace(os.sep, "/")
            for p in skill.folder.rglob("*") if p.is_file() and p.name != "SKILL.md"
        )
        extra = "\n\n[Files in this skill: " + ", ".join(files) + "]" if files else ""
        return skill.body + extra

    def _inside(self, skill, relative):
        base = skill.folder.resolve()
        target = (base / relative).resolve()
        if base != target and base not in target.parents:
            raise SkillError("That path is outside the skill folder. Use a path like references/policy.md.")
        return target

    # Level 3
    def read_resource(self, name, path):
        skill = self._get(name)
        target = self._inside(skill, path)
        if not target.is_file():
            raise SkillError(f"No file '{path}' in skill '{name}'. See the file list that came with the skill.")
        try:
            text = target.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            raise SkillError("That file is not text, so it cannot be read.") from None
        if len(text) > MAX_FILE_CHARS:
            text = text[:MAX_FILE_CHARS] + f"\n... (cut: {len(text) - MAX_FILE_CHARS} more characters)"
        return text

    def run_script(self, name, script, args=()):
        skill = self._get(name)
        target = self._inside(skill, script)
        if target.suffix != ".py" or target.parent.name != "scripts" or not target.is_file():
            raise SkillError("Only Python files inside the skill's scripts/ folder can be run.")
        args = [str(a) for a in args]
        for a in args:
            if a.startswith("/") or ".." in Path(a).parts or (len(a) > 1 and a[1] == ":"):
                raise SkillError("Give file paths inside the project folder, like samples/expenses.csv.")
        try:
            done = subprocess.run(
                [sys.executable, "-I", str(target), *args],
                cwd=config.ROOT, env=_safe_env(), capture_output=True, text=True, timeout=SCRIPT_TIMEOUT,
            )
        except subprocess.TimeoutExpired:
            raise SkillError(f"The script ran longer than {SCRIPT_TIMEOUT} seconds and was stopped.") from None
        out = (done.stdout + (f"\n[error output]\n{done.stderr}" if done.returncode else "")).strip()
        if len(out) > MAX_SCRIPT_OUTPUT:
            out = out[:MAX_SCRIPT_OUTPUT] + f"\n... (cut: {len(out) - MAX_SCRIPT_OUTPUT} more characters)"
        return out or "(the script printed nothing)"
