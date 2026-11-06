# graph.py: a tiny knowledge graph. Facts are stored as (subject, relation, object) triples.
# A question that needs two facts joined together ("multi-hop") can follow the links.
from rag import llm
from rag.retrieval import store

EXTRACT = """Extract facts from the text as triples. Use short lowercase names, and the same name every time for the same thing.
Reply with JSON only: {{"triples": [["subject", "relation", "object"]]}}

Text:
{text}"""


def _con():
    con = store.connect()
    con.execute("CREATE TABLE IF NOT EXISTS triples (subject TEXT, relation TEXT, object TEXT, source TEXT)")
    return con


def build():
    """Read every stored chunk and extract triples. One model call per chunk, so run it once."""
    items, _ = store.load_all()
    con = _con()
    con.execute("DELETE FROM triples")
    total = 0
    for c in items:
        data = llm.extract_json(llm.chat([{"role": "user", "content": EXTRACT.format(text=c["text"])}], max_tokens=300), {})
        for t in data.get("triples", []) if isinstance(data, dict) else []:
            if isinstance(t, list) and len(t) == 3:
                con.execute("INSERT INTO triples VALUES (?,?,?,?)", (*[str(x).lower() for x in t], c["source"]))
                total += 1
    con.commit()
    con.close()
    return total


def facts_for(question, hops=2, limit=12):
    """Find names from the graph that appear in the question, then follow links for `hops` steps."""
    con = _con()
    rows = con.execute("SELECT subject, relation, object FROM triples").fetchall()
    con.close()
    q = question.lower()
    names = {n for s, _, o in rows for n in (s, o) if n and n in q}
    found = []
    for _ in range(hops):
        step = [r for r in rows if (r[0] in names or r[2] in names) and r not in found]
        found += step
        names |= {x for r in step for x in (r[0], r[2])}
    return [f"{s} {r} {o}." for s, r, o in found[:limit]]
