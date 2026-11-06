# ask.py: ask a question. Usage: python ask.py [--multi | --hyde] "How long do I have to return a tent?"
import sys

from rag.caching import cache
from rag import pipeline

mode = "multi" if "--multi" in sys.argv else "hyde" if "--hyde" in sys.argv else "plain"
words = [a for a in sys.argv[1:] if not a.startswith("--")]
result = pipeline.answer(" ".join(words) or "How long do I have to return a tent?", mode=mode)
print(result["answer"])
print("\nSources:")
for i, c in enumerate(result["chunks"], 1):
    print(f"  [{i}] {c['source']}  {c['heading']}")
print(f"\ncached: {result['cached']}   cache stats: {cache.stats}")
print(f"time per stage (ms): {result['timings']}")
