# embed.py: turn text into vectors. Vectors are cached, because the same text always gives the same vector.
import base64
import hashlib
import pathlib

import numpy as np

from rag.caching import cache
from rag.ingestion import chunking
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

# ---- Pictures: embed the picture itself, not only words about it ----
# nemotron-3.5-embed-1b puts text and pictures in ONE shared space, so a text question can find a picture.
# It reads PNG and JPEG. A picture goes in as a data URL; text before it is allowed (the "caption").
IMAGE_TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg"}


def _embed_image_api(item, modality):
    resp = llm.client().embeddings.create(
        model=config.EMBED_MODEL,
        input=[item],
        encoding_format="float",
        # A picture is always stored, so its kind is always "passage".
        extra_body={"modality": [modality], "input_type": "passage", "truncate": "END"},
    )
    return resp.data[0].embedding


_embed_image_api = with_retry(_embed_image_api)


def can_embed_image(path):
    return pathlib.Path(path).suffix.lower() in IMAGE_TYPES


def embed_image(path, caption=""):
    """One vector for a picture, plus its caption if you give one. Cached by the picture's bytes."""
    p = pathlib.Path(path)
    mime = IMAGE_TYPES.get(p.suffix.lower())
    if not mime:
        raise ValueError(f"{p.name}: only PNG and JPEG pictures can be embedded directly")
    raw = p.read_bytes()
    key = cache.make_key("embed-image", config.EMBED_MODEL, hashlib.sha256(raw).hexdigest(), caption)
    vec = cache.get("embed", key)
    if vec is None:
        b64 = base64.b64encode(raw).decode()
        item = f"{caption} data:{mime};base64,{b64}".strip()
        vec = _embed_image_api(item, "text_image" if caption else "image")
        cache.put("embed", key, vec, EMBED_TTL)
    return vec


def embed_chunks(chunks):
    """Vectors for chunks, in order. A chunk that came from a PNG or JPEG is embedded together with its picture."""
    vectors = [None] * len(chunks)
    text_ids = [i for i, c in enumerate(chunks) if not (c.get("image") and can_embed_image(c["image"]))]
    for i, vec in zip(text_ids, embed_texts([chunking.embed_text(chunks[i]) for i in text_ids])):
        vectors[i] = vec
    for i, c in enumerate(chunks):
        if vectors[i] is None:
            vectors[i] = embed_image(c["image"], chunking.embed_text(c))
    return vectors
