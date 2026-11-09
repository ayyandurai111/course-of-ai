# rerank.py: a second, slower model reads the question and each chunk together and orders them again.
import httpx

from rag import config
from rag.retry import with_retry


def _rerank_api(query, passages):
    resp = httpx.post(
        config.RERANK_URL,
        headers={"Authorization": f"Bearer {config.API_KEY}", "Accept": "application/json"},
        json={
            "model": config.RERANK_MODEL,
            "query": {"text": query},
            "passages": [{"text": p} for p in passages],
            "truncate": "END",
        },
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json()["rankings"]  # a list of {"index": position in passages, "logit": score}


_rerank_api = with_retry(_rerank_api)


def rerank(query, chunks, top_n=4):
    """Return the best top_n chunks. If the ranking service fails, keep the original order."""
    if not chunks:
        return []
    try:
        rankings = _rerank_api(query, [c["text"] for c in chunks])
    except Exception as e:  # a broken ranker must not break the whole answer
        print(f"(rerank failed, using the first {top_n} as they were: {e})")
        return chunks[:top_n]
    best = sorted(rankings, key=lambda r: -r["logit"])[:top_n]
    return [dict(chunks[r["index"]], rerank=r["logit"]) for r in best]
