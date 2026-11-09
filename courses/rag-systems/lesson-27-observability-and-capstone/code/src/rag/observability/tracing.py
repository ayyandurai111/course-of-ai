# tracing.py: write one line per question. When an answer is wrong, this is how you find out why.
import json
import time
from rag import config

LOG = str(config.VAR_DIR / "trace.log")


def log(event):
    """Append one JSON line. Do not put secrets or personal data in it: logs live longer than you think."""
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps({"time": round(time.time()), **event}) + "\n")
