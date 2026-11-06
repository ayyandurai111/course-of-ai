# rag.py: retrieve the best chunks, then ask the model to answer from them.
from rag.retrieval import embed
from rag import llm
from rag.retrieval import store


def retrieve(question, k=4):
    qvec = embed.embed_texts([question], "query")[0]
    return store.search(qvec, k)


def build_prompt(question, chunks):
    context = "\n\n".join(f"[{i + 1}] ({c['source']}) {c['text']}" for i, c in enumerate(chunks))
    return f"Answer the question using the context. Mention the source number like [1].\n\nContext:\n{context}\n\nQuestion: {question}"


def answer(question, k=4):
    chunks = retrieve(question, k)
    text = llm.chat([{"role": "user", "content": build_prompt(question, chunks)}])
    return {"answer": text, "chunks": chunks}
