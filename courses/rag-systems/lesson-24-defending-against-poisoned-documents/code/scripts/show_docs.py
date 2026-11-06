# show_docs.py: see what was read from a folder.
import sys

from rag.ingestion import docs
from rag import config

folder = sys.argv[1] if len(sys.argv) > 1 else str(config.DATA_DIR)
for d in docs.load_folder(folder):
    preview = d["text"][:70].replace("\n", " ")
    print(f"{d['source']:<28} page={d['page']!s:<5} {len(d['text']):>5} chars  {preview}...")
