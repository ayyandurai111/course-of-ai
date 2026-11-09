# embed.py: turn text into a list of numbers (a vector) that captures its meaning.
import numpy as np

from rag import config
from rag import llm

BATCH = 32  # texts per request


def _embed_api(texts, kind):
    resp = llm.client().embeddings.create(
        model=config.EMBED_MODEL,
        input=texts,
        encoding_format="float",
        # This model family wants to know: is this text a "passage" to store, or a "query" to search with?
        extra_body={"input_type": kind, "truncate": "END"},
    )
    return [d.embedding for d in resp.data]


def embed_texts(texts, kind="passage"):
    """kind is "passage" for documents you store, "query" for the question you search with."""
    vectors = []
    for i in range(0, len(texts), BATCH):
        vectors += _embed_api(texts[i : i + BATCH], kind)
    return vectors


def cosine(a, b):
    a, b = np.asarray(a, dtype=np.float32), np.asarray(b, dtype=np.float32)
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
