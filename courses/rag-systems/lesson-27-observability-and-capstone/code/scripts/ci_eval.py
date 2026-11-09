# ci_eval.py: a quality gate. Fails (exit code 1) if retrieval gets worse than MIN_HIT_RATE.
# Run it before every release, and in CI after any change to chunking, models or prompts.
import json
import os
import sys

from rag import pipeline
from rag import config

MIN_HIT_RATE = float(os.environ.get("MIN_HIT_RATE", "0.8"))
K = 4

items = [x for x in json.load(open(config.EVALS_DIR / "eval_set.json", encoding="utf-8")) if x.get("source")]
hits = sum(x["source"] in [c["source"] for c in pipeline.retrieve(x["question"], k=K)] for x in items)
rate = hits / len(items)
print(f"hit@{K}: {hits}/{len(items)} = {rate:.0%}   (minimum: {MIN_HIT_RATE:.0%})")
sys.exit(0 if rate >= MIN_HIT_RATE else 1)
