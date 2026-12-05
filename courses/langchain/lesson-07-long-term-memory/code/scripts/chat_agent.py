"""chat_agent.py: talk to your agent. It remembers the conversation until you type /new.
Commands: /new (fresh thread)   /history (how many messages are saved)   /quit"""
import itertools

from mylc.agent import build_agent
from mylc.memory.short_term import make_checkpointer, thread_config

agent = build_agent(checkpointer=make_checkpointer())
counter = itertools.count(1)
thread_id = f"chat-{next(counter)}"
print(f"Thread: {thread_id}. Type /quit to stop.")

while True:
    try:
        text = input("\nYou: ").strip()
    except (EOFError, KeyboardInterrupt):
        break
    if not text:
        continue
    if text == "/quit":
        break
    if text == "/new":
        thread_id = f"chat-{next(counter)}"
        print(f"Started a new thread: {thread_id}")
        continue
    if text == "/history":
        state = agent.get_state(thread_config(thread_id))
        print(f"{len(state.values.get('messages', []))} messages saved in {thread_id}")
        continue
    result = agent.invoke({"messages": [{"role": "user", "content": text}]}, thread_config(thread_id))
    print("Agent:", result["messages"][-1].content)
