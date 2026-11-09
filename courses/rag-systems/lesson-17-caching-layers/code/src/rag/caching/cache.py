# cache.py: remember results so the same work is not paid for twice. Every entry has a time to live (TTL).
import hashlib
import json
import sqlite3
import time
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
    con = _con()
    con.execute("DELETE FROM cache WHERE layer = ?" if layer else "DELETE FROM cache", (layer,) if layer else ())
    con.commit()
    con.close()
