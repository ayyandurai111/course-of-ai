# cache.py: remember results so the same work is not paid for twice. Every entry has a time to live (TTL).
import hashlib
import json
import sqlite3
import time

import numpy as np
from rag import config

DB = str(config.VAR_DIR / "cache.db")
stats = {}  # layer name -> {"hit": n, "miss": n}


def _con():
    con = sqlite3.connect(DB)
    con.execute("CREATE TABLE IF NOT EXISTS cache (key TEXT PRIMARY KEY, layer TEXT, value TEXT, expires REAL)")
    return con


def make_key(*parts):
    """A stable key from any JSON-able parts. Put EVERYTHING that changes the result in the key."""
    return hashlib.sha256(json.dumps(parts, sort_keys=True, default=str).encode()).hexdigest()


def get(layer, key):
    con = _con()
    row = con.execute("SELECT value, expires FROM cache WHERE key = ?", (key,)).fetchone()
    con.close()
    s = stats.setdefault(layer, {"hit": 0, "miss": 0})
    if row and row[1] > time.time():
        s["hit"] += 1
        return json.loads(row[0])
    s["miss"] += 1
    return None


def put(layer, key, value, ttl=86400):
    con = _con()
    con.execute("INSERT OR REPLACE INTO cache VALUES (?,?,?,?)", (key, layer, json.dumps(value), time.time() + ttl))
    con.commit()
    con.close()


def clear(layer=None):
    """Empty the whole cache, or one layer (use layer="semantic" for the meaning-based one)."""
    con = _con()
    if layer:
        con.execute("DELETE FROM cache WHERE layer = ?", (layer,))
    else:
        con.execute("DELETE FROM cache")
    con.commit()
    con.close()
    if layer in (None, "semantic"):
        con = _sem_con()
        con.execute("DELETE FROM semantic")
        con.commit()
        con.close()


# ---- Semantic layer: find an old question that MEANS the same thing ----

def _sem_con():
    con = _con()
    con.execute(
        "CREATE TABLE IF NOT EXISTS semantic (id INTEGER PRIMARY KEY AUTOINCREMENT, scope TEXT, question TEXT, vec BLOB, value TEXT, expires REAL)"
    )
    return con


def semantic_get(qvec, threshold, scope=""):
    """Return (value, similarity, old_question) of the closest cached question in the same scope, or None."""
    con = _sem_con()
    rows = con.execute("SELECT question, vec, value FROM semantic WHERE scope = ? AND expires > ?", (scope, time.time())).fetchall()
    con.close()
    s = stats.setdefault("semantic", {"hit": 0, "miss": 0})
    q = np.asarray(qvec, dtype=np.float32)
    best = None
    for question, blob, value in rows:
        v = np.frombuffer(blob, dtype=np.float32)
        sim = float(v @ q / (np.linalg.norm(v) * np.linalg.norm(q) + 1e-9))
        if best is None or sim > best[1]:
            best = (json.loads(value), sim, question)
    if best and best[1] >= threshold:
        s["hit"] += 1
        return best
    s["miss"] += 1
    return None


def semantic_put(question, qvec, value, scope="", ttl=86400):
    con = _sem_con()
    con.execute(
        "INSERT INTO semantic (scope, question, vec, value, expires) VALUES (?,?,?,?,?)",
        (scope, question, np.asarray(qvec, dtype=np.float32).tobytes(), json.dumps(value), time.time() + ttl),
    )
    con.commit()
    con.close()
