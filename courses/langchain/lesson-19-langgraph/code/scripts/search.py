"""search.py: find the chunks closest in MEANING to a question.
Try: python scripts/search.py "How long do I have to send back a tent?" """
import sys

from mylc import config
from mylc.rag.vectorstore import load_store

question = " ".join(sys.argv[1:]) or "How long do I have to send back a tent?"
store = load_store()

# similarity_search_with_score returns (chunk, score) pairs. The score is cosine similarity: higher is closer.
for chunk, score in store.similarity_search_with_score(question, k=config.TOP_K):
    text = " ".join(chunk.page_content.split())
    print(f"{score:.3f}  {chunk.metadata['source']} @{chunk.metadata['start_index']}: {text[:90]}")
