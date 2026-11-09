# observability/trace.py  (Lesson 11: one line per event, so you can read what a run did)
import json
from datetime import datetime

from minihar import config


def log_event(kind, **data):
    config.VAR_DIR.mkdir(parents=True, exist_ok=True)
    data.update(kind=kind, time=datetime.now().isoformat(timespec="seconds"))
    with open(config.TRACE_PATH, "a", encoding="utf-8") as f:
        f.write(json.dumps(data) + "\n")
