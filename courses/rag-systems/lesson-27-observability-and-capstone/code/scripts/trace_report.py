# trace_report.py: read trace.log and show what is really happening in your system.
import json
import statistics
from rag import config

rows = [json.loads(line) for line in open(config.VAR_DIR / "trace.log", encoding="utf-8")]
if not rows:
    raise SystemExit("trace.log is empty. Ask some questions first.")
cached = sum(1 for r in rows if r["cached"])
idk = sum(1 for r in rows if r["idk"])
slow = [sum(r["timings_ms"].values()) for r in rows if r["timings_ms"]]
print(f"questions:        {len(rows)}")
print(f"served from cache: {cached} ({cached / len(rows):.0%})")
print(f"'I don't know':    {idk} ({idk / len(rows):.0%})   <- many of these may mean missing documents")
if slow:
    print(f"time, not cached:  median {statistics.median(slow):.0f} ms, slowest {max(slow)} ms")
