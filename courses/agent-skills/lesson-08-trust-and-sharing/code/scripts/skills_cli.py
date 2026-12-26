# skills_cli.py: one small tool for everything in this course.
#   python scripts/skills_cli.py list                      the skills in your skills folder
#   python scripts/skills_cli.py check <folder>            the open format
#   python scripts/skills_cli.py portable <folder>         will it work elsewhere?
#   python scripts/skills_cli.py audit <folder>            warning signs
#   python scripts/skills_cli.py pack <folder> <out.zip>   make a package with a manifest
#   python scripts/skills_cli.py verify <package.zip>      check a package
import argparse
import sys
from pathlib import Path

from skillkit import catalog, package
from skillkit.audit import audit, worst
from skillkit.portable import report
from skillkit.validate import check, has_errors

p = argparse.ArgumentParser(description="Skill tools")
sub = p.add_subparsers(dest="command", required=True)
for name in ("check", "portable", "audit", "pack", "verify"):
    s = sub.add_parser(name)
    s.add_argument("path")
    if name == "pack":
        s.add_argument("out")
sub.add_parser("list")
a = p.parse_args()

if a.command == "list":
    skills, skipped = catalog.discover()
    for s in skills:
        print(f"{s.meta['name']:18s} {s.meta['description'][:70]}")
    if skipped:
        print("skipped:", ", ".join(skipped))
elif a.command == "check":
    findings = check(a.path)
    print("\n".join(map(str, findings)) or "OK")
    sys.exit(1 if has_errors(findings) else 0)
elif a.command == "portable":
    print("\n".join(map(str, report(a.path))) or "nothing found")
elif a.command == "audit":
    findings = audit(a.path)
    print(worst(findings))
    print("\n".join(map(str, findings)))
elif a.command == "pack":
    print(f"packed {package.pack(a.path, a.out)} files into {a.out}")
elif a.command == "verify":
    problems = package.verify(a.path)
    print("\n".join(problems) or "OK: every file matches the manifest")
    sys.exit(1 if problems else 0)
