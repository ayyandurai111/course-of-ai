"""memory_demo.py: two threads, side by side. Run: python scripts/memory_demo.py"""
from mylc.agent import build_agent
from mylc.memory.short_term import make_checkpointer, thread_config

agent = build_agent(checkpointer=make_checkpointer())  # the checkpointer is what gives it memory


def say(thread_id: str, text: str) -> str:
    result = agent.invoke({"messages": [{"role": "user", "content": text}]}, thread_config(thread_id))
    return result["messages"][-1].content


print("== thread 'a' ==")
print("You  : My name is Ravi and I keep the accounts.")
print("Agent:", say("a", "My name is Ravi and I keep the accounts."))
print("You  : What is my name?")
print("Agent:", say("a", "What is my name?"))

print("\n== thread 'b' (a new conversation) ==")
print("You  : What is my name?")
print("Agent:", say("b", "What is my name?"))

print("\n== back to thread 'a' ==")
print("You  : And what do I keep?")
print("Agent:", say("a", "And what do I keep?"))

state = agent.get_state(thread_config("a"))  # a snapshot of the saved state of thread 'a'
print("\nMessages saved in thread 'a':", len(state.values["messages"]))
