# safety/audit.py  (Lesson 10: a record of every tool call and what was decided)
import json
from datetime import datetime

from minihar import config


def audit(label, name, args, decision):
    config.VAR_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().isoformat(timespec="seconds")
    with open(config.AUDIT_PATH, "a", encoding="utf-8") as f:
        f.write(f"{stamp} [{label}] {name} {json.dumps(args)} -> {decision}\n")
