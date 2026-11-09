# make_eval_set.py: let the model draft one test question per chunk. YOU must read and fix them before trusting them.
import json

from rag.ingestion import chunking
from rag.ingestion import docs
from rag import llm
from rag import config

PROMPT = "Write one question that a customer might ask and that this text answers. Answer with only the question.\n\nText:\n{text}"
items = []
for c in chunking.make_chunks(docs.load_folder(config.DATA_DIR)):
    q = llm.chat([{"role": "user", "content": PROMPT.format(text=c["text"])}], max_tokens=60).strip()
    items.append({"question": q, "source": c["source"]})
json.dump(items, open(config.EVALS_DIR / "eval_set_generated.json", "w", encoding="utf-8"), indent=2)
print(f"Wrote {len(items)} questions to eval_set_generated.json. Read them and delete the bad ones.")
