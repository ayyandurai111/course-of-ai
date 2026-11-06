# agent.py: let the model decide HOW to search. Route the question, plan if it is big, check what was found.
from rag import llm
from rag import pipeline

MAX_STEPS = 3  # a hard limit, so a confused agent cannot loop forever

ROUTE = """Decide how to answer the question. Reply with JSON only: {{"route": "none" or "single" or "multi"}}
- none: a greeting or general chat that needs no documents
- single: one fact that sits in one place in the documents
- multi: needs several facts, or a comparison, from different places
Question: {question}"""

PLAN = """Split the question into 2 or 3 simple questions that can each be answered on their own.
Reply with JSON only: {{"questions": ["...", "..."]}}
Question: {question}"""

GRADE = """Does the context contain enough to answer the question? Reply with JSON only: {{"enough": true or false}}
Question: {question}
Context:
{context}"""

REPHRASE = """A search for the question below found nothing useful. Write a different search query for the same need,
using other words. Answer with only the query.
Question: {question}"""


def ask_json(prompt, default):
    return llm.extract_json(llm.chat([{"role": "user", "content": prompt}], max_tokens=150), default)


def gather(question):
    """Corrective retrieval: search, grade the result, and if it is poor, rephrase and try again."""
    search = question
    for step in range(MAX_STEPS):
        chunks = pipeline.retrieve(search)
        context = "\n".join(c["text"] for c in chunks)
        if chunks and ask_json(GRADE.format(question=question, context=context), {"enough": True}).get("enough"):
            return chunks
        print(f"   (step {step + 1}: not enough found for {search!r}, rephrasing)")
        search = llm.chat([{"role": "user", "content": REPHRASE.format(question=question)}], max_tokens=60).strip() or question
    return []  # fail closed: say "I don't know" instead of guessing


def agent_answer(question):
    route = ask_json(ROUTE.format(question=question), {"route": "single"}).get("route", "single")
    print(f"   (route: {route})")
    if route == "none":
        return {"answer": llm.chat([{"role": "user", "content": question}]), "route": route, "chunks": []}

    questions = [question]
    if route == "multi":
        questions = ask_json(PLAN.format(question=question), {"questions": [question]}).get("questions", [question])[:3]
    chunks, seen = [], set()
    for q in questions:
        for c in gather(q):
            if c["id"] not in seen:
                seen.add(c["id"])
                chunks.append(c)
    if not chunks:
        return {"answer": pipeline.IDK, "route": route, "chunks": []}
    return {"answer": llm.chat(pipeline.build_messages(question, chunks)), "route": route, "chunks": chunks}
