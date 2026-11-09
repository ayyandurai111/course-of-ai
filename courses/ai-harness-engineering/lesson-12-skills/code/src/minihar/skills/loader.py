# skills/loader.py  (Lesson 12: find skills and read them)
#
# A skill is a folder with a SKILL.md file. The file starts with a small header
# (name and description) between two lines of three dashes, then the instructions.
import os

from minihar import config

SKILLS_DIR = str(config.SKILLS_DIR)  # the skills/ folder in your project
MAX_SKILL_CHARS = 8000  # one load never returns more than this


def parse_skill_file(text):
    """Split SKILL.md into (header dict, body). Only simple 'key: value' lines are read."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError("SKILL.md must start with a line of three dashes (---).")
    try:
        end = next(i for i in range(1, len(lines)) if lines[i].strip() == "---")
    except StopIteration:
        raise ValueError("The header of SKILL.md is not closed with a second line of three dashes.")
    header = {}
    for line in lines[1:end]:
        if ":" in line and not line.startswith((" ", "\t")):
            key, value = line.split(":", 1)
            header[key.strip()] = value.strip().strip("\"'")
    return header, "\n".join(lines[end + 1:]).strip()


def check_name(name, folder):
    if not name:
        return "the name is missing"
    if len(name) > 64:
        return "the name is longer than 64 characters"
    if not all(c in "abcdefghijklmnopqrstuvwxyz0123456789-" for c in name):
        return "the name may only use lowercase letters, numbers and hyphens"
    if name.startswith("-") or name.endswith("-") or "--" in name:
        return "the name must not start or end with a hyphen or have two hyphens in a row"
    if name != folder:
        return f"the name '{name}' must be the same as the folder name '{folder}'"
    return None


def read_skill(folder_path):
    """Return a skill as a dict, or raise ValueError saying what is wrong."""
    folder = os.path.basename(folder_path)
    path = os.path.join(folder_path, "SKILL.md")
    if not os.path.isfile(path):
        raise ValueError("there is no SKILL.md file")
    with open(path, encoding="utf-8") as f:
        header, body = parse_skill_file(f.read())
    problem = check_name(header.get("name", ""), folder)
    if problem:
        raise ValueError(problem)
    description = header.get("description", "")
    if not description:
        raise ValueError("the description is missing")
    if len(description) > 1024:
        raise ValueError("the description is longer than 1024 characters")
    return {"name": header["name"], "description": description, "path": folder_path, "body": body}


def discover(root=SKILLS_DIR):
    """Find every valid skill. Returns (skills, problems). A broken skill is skipped, never a crash."""
    skills, problems = {}, []
    if not os.path.isdir(root):
        return skills, problems
    for folder in sorted(os.listdir(root)):
        full = os.path.join(root, folder)
        if not os.path.isdir(full) or folder.startswith("."):
            continue
        try:
            skills[folder] = read_skill(full)
        except ValueError as e:
            problems.append(f"{folder}: {e}")
    return skills, problems


def catalog(skills):
    """One line per skill: this is all the model sees until it loads one."""
    return "\n".join(f"- {s['name']}: {s['description']}" for s in skills.values())


def other_files(skill):
    """The files of a skill besides SKILL.md, as paths inside the skill folder."""
    found = []
    for folder, dirs, files in os.walk(skill["path"]):
        dirs[:] = sorted(d for d in dirs if not d.startswith("."))
        for name in sorted(files):
            rel = os.path.relpath(os.path.join(folder, name), skill["path"]).replace(os.sep, "/")
            if rel != "SKILL.md":
                found.append(rel)
    return found


def load(name, file="SKILL.md", root=SKILLS_DIR):
    """Return the text of a skill (or one of its files), ready to give to the model."""
    skills, _ = discover(root)
    if name not in skills:
        known = ", ".join(skills) or "none"
        raise ValueError(f"There is no skill called '{name}'. Skills you have: {known}")
    skill = skills[name]
    if file == "SKILL.md":
        text = skill["body"]
    else:
        # The file must stay inside this skill's folder (no '..', no links that point away).
        base = os.path.realpath(skill["path"])
        full = os.path.realpath(os.path.join(base, file))
        if not full.startswith(base + os.sep) or not os.path.isfile(full):
            raise ValueError(
                f"The skill '{name}' has no file '{file}'. Files in it: "
                + (", ".join(other_files(skill)) or "none")
            )
        with open(full, encoding="utf-8", errors="replace") as f:
            text = f.read()
    if len(text) > MAX_SKILL_CHARS:
        text = text[:MAX_SKILL_CHARS] + f"\n[Cut off after {MAX_SKILL_CHARS} characters.]"
    extra = other_files(skill)
    if file == "SKILL.md" and extra:
        text += (
            "\n\n[This skill has more files: " + ", ".join(extra)
            + f". Load one only when you need it, with load_skill('{name}', '<file>').]"
        )
    return text
