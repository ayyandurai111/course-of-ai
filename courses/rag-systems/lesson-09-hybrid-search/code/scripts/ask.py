# ask.py: ask a question. Usage: python ask.py "How long do I have to return a tent?"
import sys

from rag import pipeline

result = pipeline.answer(" ".join(sys.argv[1:]) or "How long do I have to return a tent?")
print(result["answer"])
print("\nSources:")
for i, c in enumerate(result["chunks"], 1):
    print(f"  [{i}] {c['source']}  {c['heading']}")
