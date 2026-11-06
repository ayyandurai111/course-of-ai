# embed.py: turn text into vectors. Vectors are cached, because the same text always gives the same vector.
import numpy as np

from rag.caching import cache
from rag import config
from rag import llm
from rag.retry import with_retry

BATCH = 32  # texts per request
EMBED_TTL = 30 * 86400


def _embed_api(texts, kind):
    resp = llm.client().embeddings.create(
        model=config.EMBED_MODEL,
        input=texts,
        encoding_format="float",
        extra_body={"input_type": kind, "truncate": "END"},
    )
    return [d.embedding for d in resp.data]


_embed_api = with_retry(_embed_api)


def embed_texts(texts, kind="passage"):
    """kind is "passage" for documents you store, "query" for the question you search with."""
    keys = [cache.make_key("embed", config.EMBED_MODEL, kind, t) for t in texts]
    vectors = [cache.get("embed", k) for k in keys]
    missing = [i for i, v in enumerate(vectors) if v is None]
    for start in range(0, len(missing), BATCH):
        batch = missing[start : start + BATCH]
        for i, vec in zip(batch, _embed_api([texts[i] for i in batch], kind)):
            vectors[i] = vec
            cache.put("embed", keys[i], vec, EMBED_TTL)
    return vectors


def cosine(a, b):
    a, b = np.asarray(a, dtype=np.float32), np.asarray(b, dtype=np.float32)
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
