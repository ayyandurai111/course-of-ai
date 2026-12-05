# memory/short_term.py: short-term memory = the conversation so far, saved per THREAD.
# The agent keeps the messages in its state. A checkpointer saves that state after every step,
# and a thread id says WHICH conversation to load.


def make_checkpointer():
    """InMemorySaver keeps the threads in this program's memory: they are gone when the program stops.
    For real use, switch to a database-backed checkpointer (the LangGraph docs list several)."""
    from langgraph.checkpoint.memory import InMemorySaver

    return InMemorySaver()


def thread_config(thread_id: str) -> dict:
    """The second argument of invoke/stream. Same thread id = same conversation."""
    return {"configurable": {"thread_id": thread_id}}
