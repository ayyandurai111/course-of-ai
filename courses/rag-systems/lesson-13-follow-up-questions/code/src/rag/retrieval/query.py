# query.py: change the user's question before searching.
from rag import llm

REWRITE = """Below is a chat and then a follow-up question.
Rewrite the follow-up so it can be understood on its own, without the chat. Keep every name and number.
If it already stands on its own, repeat it unchanged. Answer with only the question.

Chat:
{history}

Follow-up: {question}"""


def standalone_question(question, history):
    """history is a list of (question, answer) pairs. Only the last 3 turns are used."""
    if not history:
        return question
    text = "\n".join(f"User: {q}\nAssistant: {a}" for q, a in history[-3:])
    rewritten = llm.chat([{"role": "user", "content": REWRITE.format(history=text, question=question)}], max_tokens=100)
    return rewritten.strip() or question
