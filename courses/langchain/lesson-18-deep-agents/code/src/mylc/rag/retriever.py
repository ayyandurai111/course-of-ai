# rag/retriever.py: one function, search(), that does vector, keyword or hybrid search,
# with an optional metadata filter, MMR and reranking.
from mylc import config
from mylc.rag.fusion import reciprocal_rank_fusion
from mylc.rag.keyword import keyword_search


def vector_search(store, query, k, source=None, mmr=False):
    """Search by meaning. source: only chunks of that file (a metadata filter). The in-memory store takes a
    function that says yes or no for each chunk. Other stores use their own filter syntax.
    mmr: Maximal Marginal Relevance picks results that are relevant AND different from each other."""
    only_source = (lambda doc: doc.metadata.get("source") == source) if source else None
    if mmr:
        return store.max_marginal_relevance_search(query, k=k, fetch_k=max(k * 4, 12), filter=only_source)
    return store.similarity_search(query, k=k, filter=only_source)


def keyword_only(chunks, query, k, source=None):
    pool = [c for c in chunks if source is None or c.metadata.get("source") == source]
    return [doc for doc, _score in keyword_search(query, pool, k=k)]


def search(store, chunks, query, mode="hybrid", k=None, source=None, mmr=False, rerank=False):
    """mode: 'vector', 'keyword' or 'hybrid'. rerank=True fetches a wider list first and lets the reranker choose."""
    k = k or config.TOP_K
    wide = max(k * 3, 8) if (mode == "hybrid" or rerank) else k
    if mode == "vector":
        results = vector_search(store, query, wide, source, mmr)
    elif mode == "keyword":
        results = keyword_only(chunks, query, wide, source)
    elif mode == "hybrid":
        results = reciprocal_rank_fusion(
            [vector_search(store, query, wide, source, mmr), keyword_only(chunks, query, wide, source)]
        )
    else:
        raise ValueError(f"Unknown mode '{mode}'. Use 'vector', 'keyword' or 'hybrid'.")
    if rerank:
        from mylc.rag.rerank import rerank_docs

        return rerank_docs(query, results, top_n=k)
    return results[:k]
