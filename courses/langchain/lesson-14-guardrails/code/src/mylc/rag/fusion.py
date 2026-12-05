# rag/fusion.py: merge two or more ranked lists into one with Reciprocal Rank Fusion (RRF).
# The scores of keyword search and vector search are not comparable, but their RANKS are.


def doc_key(doc) -> str:
    """A name for a chunk: the same chunk found by two searches must be recognised as one."""
    return f"{doc.metadata.get('source')}:{doc.metadata.get('start_index')}"


def reciprocal_rank_fusion(rankings: list, k: int = 60, top=None) -> list:
    """rankings: a list of lists of docs, each best first. A doc gets 1 / (k + rank) from every list it is in,
    and the points are added up. A doc found by several searches rises to the top."""
    scores, docs = {}, {}
    for ranking in rankings:
        for rank, doc in enumerate(ranking, start=1):
            key = doc_key(doc)
            docs[key] = doc
            scores[key] = scores.get(key, 0.0) + 1.0 / (k + rank)
    merged = [docs[key] for key in sorted(scores, key=lambda key: -scores[key])]
    return merged[:top] if top else merged
