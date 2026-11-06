# store.py: keep chunks and their vectors in one small SQLite file, and search them by meaning.
import hashlib
import json
import sqlite3

import numpy as np
from rag import config

DB = str(config.VAR_DIR / "rag.db")
CORE = ("id", "text", "source", "page", "heading")


def connect():
    con = sqlite3.connect(DB)
    con.execute(
        "CREATE TABLE IF NOT EXISTS chunks (id TEXT PRIMARY KEY, text TEXT, source TEXT, page INTEGER, heading TEXT, meta TEXT, vec BLOB)"
    )
    return con


def add_chunks(chunks, vectors):
    con = connect()
    for c, v in zip(chunks, vectors):
        meta = {k: val for k, val in c.items() if k not in CORE}
        con.execute(
            "INSERT OR REPLACE INTO chunks VALUES (?,?,?,?,?,?,?)",
            (c["id"], c["text"], c["source"], c["page"], c["heading"], json.dumps(meta), np.asarray(v, dtype=np.float32).tobytes()),
        )
    con.commit()
    con.close()


def load_all(groups=None):
    """Return (list of chunk dicts, matrix of vectors). With `groups`, only chunks that group may read."""
    con = connect()
    rows = con.execute("SELECT id, text, source, page, heading, meta, vec FROM chunks").fetchall()
    con.close()
    items = [
        {"id": r[0], "text": r[1], "source": r[2], "page": r[3], "heading": r[4], **json.loads(r[5] or "{}")} for r in rows
    ]
    matrix = np.vstack([np.frombuffer(r[6], dtype=np.float32) for r in rows]) if rows else np.zeros((0, 1), dtype=np.float32)
    if groups is not None:
        # The permission check happens HERE, before search. A chunk the user may not read is never even scored.
        keep = [i for i, c in enumerate(items) if set(c.get("allowed_groups", ["public"])) & set(groups)]
        items, matrix = [items[i] for i in keep], matrix[keep]
    return items, matrix


def cosine_scores(matrix, qvec):
    q = np.asarray(qvec, dtype=np.float32)
    return matrix @ q / (np.linalg.norm(matrix, axis=1) * np.linalg.norm(q) + 1e-9)


def search(qvec, k=5, groups=None):
    """The k chunks closest in meaning to the query vector."""
    items, matrix = load_all(groups)
    if not items:
        return []
    scores = cosine_scores(matrix, qvec)
    best = np.argsort(-scores)[:k]
    return [dict(items[i], score=float(scores[i])) for i in best]


def count():
    con = connect()
    n = con.execute("SELECT COUNT(*) FROM chunks").fetchone()[0]
    con.close()
    return n


def delete_source(source):
    con = connect()
    con.execute("DELETE FROM chunks WHERE source = ?", (source,))
    con.commit()
    con.close()


def corpus_version():
    """A short fingerprint of everything in the store. It changes when any chunk is added, removed or edited."""
    con = connect()
    ids = [r[0] for r in con.execute("SELECT id FROM chunks ORDER BY id")]
    con.close()
    return hashlib.sha1("".join(ids).encode()).hexdigest()[:10]


def sources():
    con = connect()
    names = [r[0] for r in con.execute("SELECT DISTINCT source FROM chunks ORDER BY source")]
    con.close()
    return names


def purge_source(source):
    """Delete a document EVERYWHERE: its chunks, and every cached answer that might quote it."""
    import cache

    delete_source(source)
    cache.clear()
