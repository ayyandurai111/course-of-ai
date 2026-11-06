#!/usr/bin/env python3
"""Turn a table of contents into an empty course skeleton in this platform's format.

Usage:
  python scaffold_course.py TOC.md --title "My Course" [--slug my-course] [--out courses] [--intro auto|yes|no] [--sort 1]

TOC.md can be any of these (mix is fine):
  1. Tool Design                    numbered list
  - Tool Design: write good tools   bullets, optional ": goal" or " - goal"
  ## Lesson 3: Tool Design          headings
  Indented bullets under a lesson become that lesson's steps.

Every generated file contains the marker TODO-FILL, so validate_course.py reports
exactly what is still unwritten.
"""
import argparse, json, re, sys
from pathlib import Path

INTRO_WORDS = re.compile(r"^(intro(duction)?|welcome|getting started|start here|setup|orientation)\b", re.I)
PREFIX = re.compile(r"^\s*(?:#{1,6}\s*)?(?:[-*+]\s+|\d+[.)]\s+)?(?:(?:lesson|module|chapter|part|unit|day|week|session)\s*(\d+)?\s*[:.\-–—)]?\s*)?", re.I)


def slugify(text, limit=40):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    s = s[:limit].strip("-")
    return s or "lesson"


def split_goal(text):
    m = re.split(r"\s+[–—-]\s+|:\s+", text, maxsplit=1)
    return (m[0].strip(), m[1].strip()) if len(m) == 2 else (text.strip(), "")


def parse_toc(raw):
    lessons = []
    for line in raw.splitlines():
        if not line.strip():
            continue
        indent = len(line) - len(line.lstrip(" \t"))
        stripped = line.strip()
        is_heading = stripped.startswith("#")
        # Indented bullets belong to the previous lesson as steps.
        if indent >= 2 and lessons and not is_heading:
            topic = PREFIX.sub("", line, count=1).strip()
            if topic:
                lessons[-1]["topics"].append(topic)
            continue
        m = PREFIX.match(line)
        text = line[m.end():].strip()
        if not text:
            continue
        title, goal = split_goal(text)
        lessons.append({"title": title, "goal": goal, "topics": []})
    return lessons


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("toc")
    ap.add_argument("--title", required=True)
    ap.add_argument("--slug")
    ap.add_argument("--out", default="courses")
    ap.add_argument("--intro", choices=["auto", "yes", "no"], default="auto",
                    help="auto: first TOC item is lesson 1 if it looks like an introduction, otherwise one is added")
    ap.add_argument("--sort", type=int, default=0)
    a = ap.parse_args()

    lessons = parse_toc(Path(a.toc).read_text(encoding="utf8"))
    if not lessons:
        sys.exit("No lessons found in the TOC.")

    # Lessons always start at 1, and lesson 1 is the introduction (it asks for the learner's goal).
    has_intro = bool(INTRO_WORDS.match(lessons[0]["title"]))
    if a.intro != "no" and not has_intro:
        lessons.insert(0, {"title": "Introduction", "goal": "", "topics": []})
        has_intro = True
    start = 1

    slug = a.slug or slugify(a.title, 64)
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}", slug):
        sys.exit(f"Bad slug {slug!r}: use a-z, 0-9 and dashes (max 64).")
    root = Path(a.out) / slug
    if root.exists():
        sys.exit(f"{root} already exists. Pick another --slug or remove it first.")
    root.mkdir(parents=True)

    (root / "course.json").write_text(json.dumps(
        {"title": a.title, "description": "TODO-FILL one or two sentences", "published": False, "sort": a.sort},
        indent=2, ensure_ascii=False) + "\n", encoding="utf8")

    for i, l in enumerate(lessons):
        n = start + i
        d = root / f"lesson-{n:02d}-{slugify(l['title'])}"
        (d / "code").mkdir(parents=True)
        steps = l["topics"] or ["TODO-FILL first idea", "TODO-FILL build it", "TODO-FILL break it"]
        body = [f"# Lesson {n}: {l['title']}", "", f"Goal: {l['goal'] or 'TODO-FILL one sentence: what the learner can do after this lesson'}", ""]
        for k, t in enumerate(steps, 1):
            body += [f"## Step {k}: {t}", "Teacher note: TODO-FILL", "", "TODO-FILL", ""]
        (d / "lesson.md").write_text("\n".join(body), encoding="utf8")
        (d / "exercise.md").write_text(
            f"# Your turn: Lesson {n}\n\nTODO-FILL\n\nYour agent can now: TODO-FILL\n", encoding="utf8")
        (d / "code" / "PLACEHOLDER.txt").write_text("TODO-FILL replace with real reference code\n", encoding="utf8")

    print(f"Created {root} with {len(lessons)} lessons (numbered {start}..{start + len(lessons) - 1}).")
    for i, l in enumerate(lessons):
        print(f"  lesson {start + i}: {l['title']}  ({len(l['topics']) or 3} steps)")


if __name__ == "__main__":
    main()
