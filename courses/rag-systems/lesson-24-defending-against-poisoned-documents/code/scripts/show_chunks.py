# show_chunks.py: see how a folder is cut. Try: python show_chunks.py fixed
import sys

from rag.ingestion import chunking
from rag.ingestion import docs
from rag import config

mode = sys.argv[1] if len(sys.argv) > 1 else "heading"
chunks = chunking.make_chunks(docs.load_folder(config.DATA_DIR), mode=mode)
print(f"{len(chunks)} chunks ({mode})\n")
for c in chunks[:6]:
    print(f"[{c['source']}] {len(c['text'])} chars")
    print(c["text"][:160].replace("\n", " | "), "\n")
