#!/usr/bin/env python3
"""build.py <repo> <course-id> : check every visual.json and write visual-preview/<course-id>.html"""
import json, re, sys
from pathlib import Path

repo, course = Path(sys.argv[1]), sys.argv[2]
html = (Path(__file__).parent.parent / "assets/player.html").read_text()
icons = set(json.loads(re.search(r"const IMG=(\{.*?\});", html, re.S)[1]))
folders = sorted((repo / "courses" / course).glob("lesson-*"))
titles, lessons, errors = [], [], []
for f in folders:
    titles.append(f.name[10:].replace("-", " ").capitalize())
    p = f / "visual.json"
    if not p.exists():
        lessons.append(None)
        continue
    try:
        L = json.loads(p.read_text())
        assert all(k in L for k in "t sub min ml N E S Q learn".split()), "missing top-level key"
        assert len(L["ml"]) == 3 and len(L["learn"]) == 3, "ml and learn need 3 items"
        for x, y, icon, *_ in L["N"].values():
            assert 70 <= x <= 530 and 50 <= y <= 270, "box outside the diagram"
            assert icon in icons, f"unknown icon {icon}"
        assert all(a in L["N"] and b in L["N"] for a, b in L["E"].values()), "bad edge"
        for s in L["S"]:
            assert len(s["m"]) == 3, "each step needs 3 meters"
            assert all(i in L["N"] for i in s["on"] + s.get("pk", []) + s["bub"][:1]), "unknown box"
            assert all(e in L["E"] for e in s["ed"]), "unknown edge"
            assert len(s["bub"][1]) <= 40, "bubble text over 40 characters"
        # content must come from the lesson, and the diagram must flow
        norm = lambda x: " ".join(re.sub(r"[*`]", "", x).split()).lower()
        text = norm("\n".join(l for l in (f / "lesson.md").read_text().splitlines() if not l.startswith("Teacher note")))
        seen, used, targets = set(), set(), {b for _, b in L["E"].values()}
        for n, s in enumerate(L["S"], 1):
            assert s.get("src") and norm(s["src"]) in text, f"step {n}: src is not in lesson.md"
            for num in re.findall(r"\d+", " ".join([s["t"], s["p"], s["bub"][1]])):
                assert re.search(rf"(?<!\d){num}(?!\d)", text), f"step {n}: number {num} is not in lesson.md"
            a, z = s.get("pk") or [None, None]
            if a and a != z:
                line = [k for k, v in L["E"].items() if set(v) == {a, z}]
                assert line and s["ed"] == line[:1], f"step {n}: dot and highlighted line do not match"
                assert L["E"][line[0]] == [a, z], f"step {n}: dot moves against the line direction"
                assert a in seen or a not in targets, f"step {n}: starts at a box nothing has reached"
                used.add(line[0])
                seen.add(z)
        assert used == set(L["E"]) or not used, "some lines are never used by a step"
        assert all(0 <= q["ok"] < len(q["o"]) for q in L["Q"]), "bad quiz answer"
        lessons.append(L)
    except (AssertionError, KeyError, ValueError) as e:
        errors.append(f"{f.name}: {e}")
        lessons.append(None)
if errors:
    sys.exit("\n".join(errors))
if not lessons or not lessons[0]:
    sys.exit("lesson 1 needs a visual.json first")
groups = [[f"Lessons {a+1}–{min(a+6, len(titles))}", a, a + 6] for a in range(0, len(titles), 6)]
for key, val in {"TITLES": titles, "GROUPS": groups, "LESSONS": lessons}.items():
    html = html.replace(f"__{key}__", json.dumps(val, ensure_ascii=False).replace("</", "<\\/"))
html = html.replace("__COURSE__", course.replace("-", " ").title())
out = repo / "visual-preview" / f"{course}.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html)
print(f"{out}: {sum(map(bool, lessons))}/{len(lessons)} lessons ready")
