# contextual.py: give each chunk a one-sentence note about where it comes from, before embedding it.
from rag import llm

PROMPT = """<document>
{doc}
</document>
Here is one chunk from that document:
<chunk>
{chunk}
</chunk>
Write one short sentence that says what this chunk is about in the context of the whole document, so a search can find it.
Answer with only that sentence."""


def add_context(chunks, documents):
    """Add a "context" field to every chunk. Costs one model call per chunk, so run it once at indexing time."""
    full = {}
    for d in documents:
        full[d["source"]] = full.get(d["source"], "") + d["text"] + "\n"
    for c in chunks:
        prompt = PROMPT.format(doc=full[c["source"]][:6000], chunk=c["text"])
        c["context"] = llm.chat([{"role": "user", "content": prompt}], max_tokens=80).strip()
    return chunks
