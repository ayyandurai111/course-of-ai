#!/usr/bin/env python3
"""Check a course folder against what scripts/lib/read-courses.mjs and the teacher guide expect.

Usage: python validate_course.py courses/<course-id>   (or a folder that holds many courses)
Exit code 1 if there are errors. Warnings never fail the run.
"""
import json, re, sys
from pathlib import Path

SECRET = re.compile(r"(nvapi-[A-Za-z0-9_-]{12,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|eyJ[A-Za-z0-9_-]{30,}\.)")
errors, warns = [], []
E = lambda p, m: errors.append(f"ERROR  {p}: {m}")
W = lambda p, m: warns.append(f"warn   {p}: {m}")


def check_course(cdir: Path):
    cj = cdir / "course.json"
    slug = cdir.name
    if not cj.exists():
        return E(cdir, "course.json is missing")
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}", slug):
        E(cdir, "folder name must be a slug: a-z, 0-9 and dashes (max 64)")
    try:
        meta = json.loads(cj.read_text(encoding="utf8"))
    except Exception as e:
        return E(cj, f"not valid JSON ({e})")
    if not isinstance(meta.get("title"), str) or not meta["title"].strip():
        E(cj, "title must be non-empty text")
    if "description" in meta and not isinstance(meta["description"], str):
        E(cj, "description must be text")
    elif not meta.get("description"):
        W(cj, "no description; the public course page will be empty")
    if "published" in meta and not isinstance(meta["published"], bool):
        E(cj, "published must be true or false")
    if "sort" in meta and not (isinstance(meta["sort"], int) and not isinstance(meta["sort"], bool)):
        E(cj, "sort must be a whole number")
    if meta.get("published") is not True:
        W(cj, "published is not true: the course stays hidden from the public list")

    folders = sorted(p for p in cdir.iterdir() if p.is_dir() and re.match(r"lesson-\d+-", p.name))
    for p in cdir.iterdir():
        if p.is_dir() and p.name.startswith("lesson") and not re.match(r"lesson-\d+-", p.name):
            E(p, "folder must be named lesson-<number>-<slug>; the loader ignores it")
    if not folders:
        return E(cdir, "no lesson-<number>-<slug> folders")

    nums = [int(re.match(r"lesson-(\d+)-", p.name).group(1)) for p in folders]
    if len(set(nums)) != len(nums):
        E(cdir, f"duplicate lesson numbers: {nums}")
    first = nums[0]
    if first != 1:
        E(cdir, f"first lesson is {first}; every course starts at lesson 1 (the introduction)")
    if nums != list(range(first, first + len(nums))):
        W(cdir, f"lesson numbers have gaps or are out of order: {nums} (progress is saved by number)")

    for folder, n in zip(folders, nums):
        check_lesson(folder, n)


def check_lesson(d: Path, n: int):
    lm, ex, code = d / "lesson.md", d / "exercise.md", d / "code"
    if not lm.exists():
        E(d, "lesson.md is missing")
        return
    text = lm.read_text(encoding="utf8")
    lines = text.splitlines()
    m = re.match(r"#\s*Lesson\s+(\d+):\s*(.+)", lines[0] if lines else "")
    if not m:
        E(lm, "first line must be '# Lesson N: Title'")
    elif int(m.group(1)) != n:
        E(lm, f"title says Lesson {m.group(1)} but the folder number is {n}")
    if not re.search(r"^Goal:\s*\S", text, re.M):
        W(lm, "no 'Goal:' line in the header")

    parts = re.split(r"^(?=## )", text, flags=re.M)
    steps = [p for p in parts[1:] if p.startswith("## ")]
    if not steps:
        E(lm, "no '## Step ...' headings: the lesson would have zero steps")
    for i, s in enumerate(steps, 1):
        head = s.splitlines()[0]
        mm = re.match(r"##\s*Step\s+(\d+):\s*\S", head)
        if not mm:
            W(lm, f"heading {head!r} should look like '## Step {i}: Title'")
        elif int(mm.group(1)) != i:
            W(lm, f"step numbered {mm.group(1)} but it is step {i}")
        if i == 1 and "Teacher note:" not in s:
            W(lm, "step 1 has no 'Teacher note:' (tell the AI what to do and when to stop)")
        if len(s.split()) < 40:
            W(lm, f"step {i} is very short ({len(s.split())} words)")
    if n == 1:
        if "save_goal" not in text:
            E(lm, "lesson 1 (the introduction) must tell the AI to call save_goal")
        if "get_exercise" not in text:
            W(lm, "lesson 1 should end by telling the AI to call get_exercise")

    if not ex.exists():
        E(d, "exercise.md is missing")
    else:
        et = ex.read_text(encoding="utf8")
        if not et.lstrip().startswith("# Your turn:"):
            W(ex, "should start with '# Your turn: ...'")
        if not re.search(r"^Your agent can now:", et, re.M):
            W(ex, "should end with 'Your agent can now: ...'")
    if not code.is_dir():
        E(d, "code/ folder is missing (the loader fails without it)")
        files = []
    else:
        files = [f for f in code.rglob("*") if f.is_file() and "__pycache__" not in f.parts and f.suffix != ".pyc"]
        if not files:
            W(code, "no reference code in this lesson")

    for f in [lm, ex, *files]:
        if not f.exists():
            continue
        try:
            body = f.read_text(encoding="utf8")
        except UnicodeDecodeError:
            E(f, "not UTF-8 text")
            continue
        if "TODO-FILL" in body:
            E(f, "still contains the TODO-FILL placeholder")
        if SECRET.search(body):
            E(f, "looks like a real secret/API key: remove it and use an environment variable")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    root = Path(sys.argv[1])
    targets = [root] if (root / "course.json").exists() else [p for p in sorted(root.iterdir()) if (p / "course.json").exists()]
    if not targets:
        sys.exit(f"No course.json found in {root} or its subfolders.")
    for c in targets:
        check_course(c)
        nl = len([p for p in c.iterdir() if p.is_dir() and re.match(r"lesson-\d+-", p.name)])
        print(f"{c.name}: {nl} lessons")
    for line in warns + errors:
        print(line)
    print(f"\n{len(errors)} error(s), {len(warns)} warning(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
