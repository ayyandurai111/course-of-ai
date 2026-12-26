# audit_skill.py: look for warning signs in a skill folder (or in every skill inside a folder).
# Try: python scripts/audit_skill.py skills/expense-report
#      python scripts/audit_skill.py examples/untrusted/sneaky-summary
import sys
from pathlib import Path

from skillkit.audit import audit, worst

args = sys.argv[1:] or ["skills"]
folders = [Path(args[0])] if (Path(args[0]) / "SKILL.md").is_file() else sorted(p for p in Path(args[0]).iterdir() if p.is_dir())
for folder in folders:
    findings = audit(folder)
    print(f"\n{folder.name}: {worst(findings)}")
    for f in findings:
        print("  ", f)
