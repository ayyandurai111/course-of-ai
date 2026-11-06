# skills/loader.py  (Lesson 13: find skills, check them, and only trust the ones a person approved)
#
# A skill is a folder with a SKILL.md file. The file starts with a small header
# (name and description) between two lines of three dashes, then the instructions.
#
#   python scripts/skills.py check            look for mistakes in every skill
#   python scripts/skills.py status           which skills are approved
#   python scripts/skills.py approve NAME     read a skill, then approve it (you type y)
import hashlib
import json
import os
import re
import shlex
import subprocess
import sys

from minihar import config

SKILLS_DIR = str(config.SKILLS_DIR)  # the skills/ folder in your project
LOCK_PATH = str(config.SKILLS_LOCK)  # which skills a person approved, and the fingerprint of their files
MAX_SKILL_CHARS = 8000  # one load never returns more than this
SCRIPT_TIMEOUT = 10     # seconds a skill script may run
MAX_SCRIPT_OUTPUT = 3000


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
    skill = find(name, root)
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


# ---- Trust: a skill is only used when a person approved exactly these files ----

def hash_skill(folder_path):
    """One fingerprint for every file in the skill folder. Any change to any file changes it."""
    digest = hashlib.sha256()
    for folder, dirs, files in os.walk(folder_path):
        dirs[:] = sorted(d for d in dirs if not d.startswith(".") and d != "__pycache__")
        for name in sorted(files):
            full = os.path.join(folder, name)
            rel = os.path.relpath(full, folder_path).replace(os.sep, "/")
            digest.update(rel.encode() + b"\0")
            with open(full, "rb") as f:
                digest.update(f.read() + b"\0")
    return digest.hexdigest()


def read_lock(lock_path=LOCK_PATH):
    if not os.path.isfile(lock_path):
        return {}
    with open(lock_path, encoding="utf-8") as f:
        return json.load(f)


def write_lock(lock, lock_path=LOCK_PATH):
    with open(lock_path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(lock, f, indent=2, sort_keys=True)
    os.replace(lock_path + ".tmp", lock_path)


def available(root=SKILLS_DIR, lock_path=LOCK_PATH):
    """The skills the agent may use: valid AND approved with exactly their current files.
    Returns (skills, problems). Every skill that is left out has a line in problems saying why."""
    found, problems = discover(root)
    lock = read_lock(lock_path)
    approved = {}
    for name, skill in found.items():
        if lock.get(name) == hash_skill(skill["path"]):
            approved[name] = skill
        elif name in lock:
            problems.append(
                f"{name}: its files changed after you approved it, so it is NOT loaded. "
                f"Read it again, then run: python scripts/skills.py approve {name}"
            )
        else:
            problems.append(
                f"{name}: not approved yet, so it is NOT loaded. "
                f"Read it, then run: python scripts/skills.py approve {name}"
            )
    return approved, problems


def find(name, root=SKILLS_DIR, lock_path=LOCK_PATH):
    skills, _ = available(root, lock_path)
    if name not in skills:
        known = ", ".join(skills) or "none"
        raise ValueError(
            f"There is no skill called '{name}' that you may use. Approved skills: {known}"
        )
    return skills[name]


def approve(name, ask=input, root=SKILLS_DIR, lock_path=LOCK_PATH):
    """Show a person everything in the skill, and save its fingerprint only if they say y."""
    found, _ = discover(root)
    if name not in found:
        raise ValueError(f"There is no valid skill called '{name}'. Run: python scripts/skills.py check")
    skill = found[name]
    files = ["SKILL.md"] + other_files(skill)
    scripts = [f for f in files if f.startswith("scripts/")]
    print(f"Skill '{name}': {skill['description']}")
    print("Files: " + ", ".join(files))
    if scripts:
        print("WARNING: this skill has scripts. A script can do anything your user account can do: " + ", ".join(scripts))
    print("--- SKILL.md ---\n" + skill["body"] + "\n--- end ---")
    if ask(f"Read the files above. Do you trust skill '{name}'? [y/N] ").strip().lower() != "y":
        print("Not approved.")
        return False
    lock = read_lock(lock_path)
    lock[name] = hash_skill(skill["path"])
    write_lock(lock, lock_path)
    print("Approved.")
    return True


# ---- Scripts: code that belongs to a skill ----

def run_script(name, script, args="", root=SKILLS_DIR, lock_path=LOCK_PATH):
    """Run one Python script from an approved skill's scripts/ folder. No shell, a time limit, short output."""
    skill = find(name, root, lock_path)
    base = os.path.realpath(os.path.join(skill["path"], "scripts"))
    full = os.path.realpath(os.path.join(base, script))
    if not full.startswith(base + os.sep) or not script.endswith(".py") or not os.path.isfile(full):
        names = sorted(f for f in os.listdir(base) if f.endswith(".py")) if os.path.isdir(base) else []
        raise ValueError(
            f"The skill '{name}' has no script '{script}'. Scripts: {', '.join(names) or 'none'}"
        )
    try:
        done = subprocess.run(
            [sys.executable, full, *shlex.split(args)],
            capture_output=True, text=True, timeout=SCRIPT_TIMEOUT,
            cwd=config.WORKSPACE,  # the script looks at the workspace, like the agent does
        )
    except subprocess.TimeoutExpired:
        raise ValueError(f"The script took longer than {SCRIPT_TIMEOUT} seconds and was stopped.")
    out = (done.stdout + done.stderr).strip() or "(no output)"
    if len(out) > MAX_SCRIPT_OUTPUT:
        out = out[:MAX_SCRIPT_OUTPUT] + "\n[Output cut off.]"
    return f"{out}\n[exit code {done.returncode}]"


# ---- Checking skills for mistakes (like a spell checker for skills) ----

def check_skill(path):
    """Return a list of warnings for one skill folder. An empty list means it looks fine."""
    skill = read_skill(path)  # raises ValueError if it is not valid at all
    warnings = []
    lines = skill["body"].count("\n") + 1
    if lines > 500:
        warnings.append(f"the main file has {lines} lines; keep it under 500 and move detail to other files")
    if not re.search(r"\buse (it )?when\b", skill["description"], re.I):
        warnings.append("the description does not say 'Use when ...', so the agent may not know when to load it")
    if len(skill["description"]) < 40:
        warnings.append("the description is very short; say what the skill does AND when to use it")
    for ref in set(re.findall(r"\b((?:references|scripts|assets)/[\w./-]*\w)", skill["body"])):
        if not os.path.isfile(os.path.join(path, ref)):
            warnings.append(f"the instructions mention '{ref}', but that file does not exist")
    return warnings


def main(argv):
    command = argv[1] if len(argv) > 1 else "check"
    if command == "check":
        found, problems = discover()
        for name, skill in found.items():
            for w in check_skill(skill["path"]):
                problems.append(f"{name}: {w}")
        print("\n".join(problems) or "All skills look fine.")
        return 1 if problems else 0
    if command == "status":
        found, _ = discover()
        approved, _ = available()
        for name in found:
            print(f"{name}: {'approved' if name in approved else 'NOT approved (or changed)'}")
        return 0
    if command == "approve" and len(argv) > 2:
        return 0 if approve(argv[2]) else 1
    print("Use: python scripts/skills.py check | status | approve NAME")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
