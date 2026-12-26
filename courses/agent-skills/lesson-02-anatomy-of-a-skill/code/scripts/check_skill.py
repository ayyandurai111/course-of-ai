# check_skill.py: check one skill folder, or every skill inside a folder, against the open format.
# Try: python scripts/check_skill.py skills/meeting-notes
#      python scripts/check_skill.py --all examples/broken
import sys
from pathlib import Path

from skillkit.validate import check, has_errors

args = sys.argv[1:]
if not args:
    sys.exit("Usage: python scripts/check_skill.py <skill folder>   or   --all <folder of skills>")
folders = sorted(p for p in Path(args[1]).iterdir() if p.is_dir()) if args[0] == "--all" else [Path(args[0])]

failed = 0
for folder in folders:
    findings = check(folder)
    print(f"\n{folder.name}: {'OK' if not findings else 'needs work'}")
    for f in findings:
        print("  ", f)
    failed += has_errors(findings)
print(f"\n{len(folders)} skill(s) checked, {failed} with errors.")
sys.exit(1 if failed else 0)
