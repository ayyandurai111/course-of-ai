# compare_skill.py: do the same task twice, without the skill and with it, and check the shape of both answers.
# Try: python scripts/compare_skill.py
#      python scripts/compare_skill.py samples/standup.txt
import sys

from skillkit import config
from skillkit.catalog import discover
from skillkit.run import run_task

path = sys.argv[1] if len(sys.argv) > 1 else str(config.ROOT / "samples" / "standup.txt")
text = open(path, encoding="utf-8").read()
skill = next(s for s in discover()[0] if s.meta["name"] == "meeting-notes")
task = "Here are notes from a meeting. Summarise them.\n\n" + text

SECTIONS = ["decisions", "action items", "open questions"]
for label, use in (("WITHOUT the skill", None), ("WITH the skill", skill)):
    answer = run_task(task, use)
    found = [s for s in SECTIONS if s in answer.lower()]
    print(f"\n===== {label} =====\n{answer}\n\nSections found: {len(found)} of {len(SECTIONS)} ({', '.join(found) or 'none'})")
