"""compare_search.py: the same question, asked four ways.
Try: python scripts/compare_search.py "Can I ship express to a PO box?"
Flags: --source shipping.md   (only that file)    --mmr   (varied results)"""
import argparse

from mylc.rag.retriever import search
from mylc.rag.vectorstore import load_chunks, load_store

parser = argparse.ArgumentParser()
parser.add_argument("question", nargs="*")
parser.add_argument("--source", default=None)
parser.add_argument("--mmr", action="store_true")
args = parser.parse_args()
question = " ".join(args.question) or "Can I ship express to a PO box?"

store, chunks = load_store(), load_chunks()
print(f"Question: {question}\n")
for label, options in (
    ("vector (meaning)", dict(mode="vector")),
    ("keyword (words)", dict(mode="keyword")),
    ("hybrid (both, merged)", dict(mode="hybrid")),
    ("hybrid + rerank", dict(mode="hybrid", rerank=True)),
):
    print(f"-- {label}")
    for doc in search(store, chunks, question, source=args.source, mmr=args.mmr, **options):
        text = " ".join(doc.page_content.split())
        score = doc.metadata.get("relevance_score")
        extra = f" (rerank {score:.2f})" if score is not None else ""
        print(f"   {doc.metadata['source']} @{doc.metadata['start_index']}{extra}: {text[:70]}")
    print()
