# query.py: change the user's question before searching.
from rag import llm

REWRITE = """Below is a chat and then a follow-up question.
Rewrite the follow-up so it can be understood on its own, without the chat. Keep every name and number.
If it already stands on its own, repeat it unchanged. Answer with only the question.

Chat:
{history}

Follow-up: {question}"""

VARIANTS = """Write {n} different ways to ask the question below, using different words. One per line, no numbers.

Question: {question}"""

HYDE = """Write a short passage (2 or 3 sentences) that could answer the question below, as it might appear in a company document.
It is fine if you are not sure about the facts. Answer with only the passage.

Question: {question}"""


def standalone_question(question, history):
    """history is a list of (question, answer) pairs. Only the last 3 turns are used."""
    if not history:
        return question
    text = "\n".join(f"User: {q}\nAssistant: {a}" for q, a in history[-3:])
    rewritten = llm.chat([{"role": "user", "content": REWRITE.format(history=text, question=question)}], max_tokens=100)
    return rewritten.strip() or question


def multi_query(question, n=3):
    """The original question plus n rewordings. Searching with all of them finds more."""
    reply = llm.chat([{"role": "user", "content": VARIANTS.format(n=n, question=question)}], max_tokens=150)
    variants = [line.strip("-* ").strip() for line in reply.splitlines() if line.strip()]
    return [question] + variants[:n]


def hyde(question):
    """HyDE: search with an invented answer instead of the question. Answers look more like documents than questions do."""
    return llm.chat([{"role": "user", "content": HYDE.format(question=question)}], max_tokens=150).strip()
