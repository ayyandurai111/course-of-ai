# eval_retrieval.py: does retrieval put the right file in the top k? Usage: python eval_retrieval.py [--k 4] [--file eval_set.json]
import json
import sys

from rag import pipeline
from rag import config


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


k = int(arg("--k", 4))
items = [x for x in json.load(open(arg("--file", str(config.EVALS_DIR / "eval_set.json")), encoding="utf-8")) if x.get("source")]

hits, reciprocal = 0, 0.0
for x in items:
    sources = [c["source"] for c in pipeline.retrieve(x["question"], k=k)]
    rank = sources.index(x["source"]) + 1 if x["source"] in sources else None
    hits += rank is not None
    reciprocal += 1 / rank if rank else 0
    print(f"{'HIT ' if rank else 'MISS'} rank={rank}  {x['question']}")

print(f"\nhit@{k}: {hits}/{len(items)} = {hits / len(items):.0%}")
print(f"MRR:    {reciprocal / len(items):.2f}   (1.00 means the right file is always first)")
