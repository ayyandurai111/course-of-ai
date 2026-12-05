"""long_chat_demo.py: a long conversation, so the context middleware has something to do.
Run: python scripts/long_chat_demo.py"""
from mylc import config
from mylc.agent import build_agent
from mylc.memory.short_term import make_checkpointer, thread_config
from mylc.middleware.context import context_middleware, summarize_history
from mylc.models import get_model

agent = build_agent(
    checkpointer=make_checkpointer(),
    middleware=context_middleware(get_model(temperature=0, max_tokens=300)),
)
thread = thread_config("long-chat")

turns = [
    "List the files in the workspace folder.",
    "Read inventory.py.",
    "Read helpers.py.",
    "Read main.py.",
    "Read notes.md.",
    "What did notes.md say, in one sentence?",
    "Which file did you list first, at the very start of this chat?",
]
for number, text in enumerate(turns, start=1):
    result = agent.invoke(
        {"messages": [{"role": "user", "content": text}]},
        {**thread, "recursion_limit": config.RECURSION_LIMIT},
    )
    saved = agent.get_state(thread).values["messages"]
    print(f"\nTurn {number}: {text}\nAgent: {result['messages'][-1].content}\n  history -> {summarize_history(saved)}")
