# rag/rerank.py: a second, slower model reads the question and each candidate together, and orders them again.
from mylc import config


def make_reranker(top_n: int):
    """NVIDIARerank is a LangChain 'document compressor': it takes documents and a query and gives back the best ones."""
    from langchain_nvidia_ai_endpoints import NVIDIARerank

    return NVIDIARerank(model=config.RERANK_MODEL, top_n=top_n, truncate="END")


def rerank_docs(query: str, docs: list, top_n: int = 3) -> list:
    """The best top_n docs. Each returned doc has metadata['relevance_score']. If the reranker fails
    (a wrong model name, no network), keep the original order: a broken ranker must not break the answer."""
    if not docs:
        return []
    try:
        return list(make_reranker(top_n).compress_documents(docs, query))
    except Exception as error:
        print(f"(rerank failed, keeping the first {top_n} as they were: {error})")
        return docs[:top_n]
