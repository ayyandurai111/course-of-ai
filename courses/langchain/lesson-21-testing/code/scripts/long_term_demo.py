"""long_term_demo.py: memory that survives NEW threads, and stays private per user.
Run: python scripts/long_term_demo.py"""
from mylc.agent import build_memory_agent
from mylc.memory.long_term import Context, load_notes, make_store
from mylc.memory.short_term import make_checkpointer, thread_config

store = make_store()
agent = build_memory_agent(store, checkpointer=make_checkpointer())


def say(user_id: str, thread_id: str, text: str) -> str:
    result = agent.invoke(
        {"messages": [{"role": "user", "content": text}]},
        thread_config(thread_id),
        context=Context(user_id=user_id),  # tells the tools WHO is talking
    )
    return result["messages"][-1].content


print("== user 'asha', thread 1: tell something worth keeping ==")
print(say("asha", "t1", "Please remember that I like very short answers and my favourite colour is green."))

print("\n== user 'asha', a NEW thread 2 ==")
print(say("asha", "t2", "What do you know about me?"))

print("\n== another user 'ben', thread 3 ==")
print(say("ben", "t3", "What do you know about me?"))

print("\nWhat is really in the store:")
for user in ("asha", "ben"):
    print(f"  {user}: {load_notes(store, user)}")
