# rag.py: retrieve the best chunks, then ask the model to answer only from them.
from rag import config
from rag.retrieval import embed
from rag import llm
from rag.retrieval import store

IDK = "I don't know based on these documents."

SYSTEM = """You answer questions using only the context given to you.
Rules:
- Use only facts that appear in the context. Never use outside knowledge.
- Cite the sources you used, like [1] or [2].
- If the context does not contain the answer, reply exactly: I don't know based on these documents.
- If two sources disagree, say so and cite both."""


def retrieve(question, k=4):
    qvec = embed.embed_texts([question], "query")[0]
    return store.search(qvec, k)


def build_messages(question, chunks):
    context = "\n\n".join(f"[{i + 1}] ({c['source']}) {c['text']}" for i, c in enumerate(chunks))
    user = f"Context:\n{context}\n\nQuestion: {question}"
    return [{"role": "system", "content": SYSTEM}, {"role": "user", "content": user}]


def answer(question, k=4):
    chunks = retrieve(question, k)
    # Nothing close enough? Do not even ask the model. This saves money and stops guessing.
    if not chunks or max(c["score"] for c in chunks) < config.MIN_SCORE:
        return {"answer": IDK, "chunks": []}
    text = llm.chat(build_messages(question, chunks))
    return {"answer": text, "chunks": chunks}
