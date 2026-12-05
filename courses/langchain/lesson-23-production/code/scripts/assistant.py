"""assistant.py: the finished assistant, in your terminal. It remembers, searches, asks before risky actions,
and stays inside its limits. Run: python scripts/assistant.py        Type /quit to stop."""
from mylc import config
from mylc.memory.long_term import Context, make_store
from mylc.memory.short_term import make_checkpointer, thread_config
from mylc.middleware.approval import approve, describe_action, messages_of, reject, run_with_decisions
from mylc.production import build_production_agent
from mylc.rag.vectorstore import load_chunks, load_store

user_id = input("Your name (it keeps your memories apart from other people's): ").strip() or "guest"
agent = build_production_agent(load_store(), load_chunks(), make_store(), make_checkpointer())
settings = {**thread_config(f"{user_id}-chat"), "recursion_limit": 40}


def ask_a_person(action):
    print(f"\n  The assistant wants to run: {describe_action(action)}")
    answer = input("  Allow it? (y/n) ").strip().lower()
    return approve() if answer.startswith("y") else reject("The user did not allow this action.")


print("Ready. Ask about the company documents or the workspace files.")
while True:
    try:
        text = input("\nYou: ").strip()
    except (EOFError, KeyboardInterrupt):
        break
    if text == "/quit":
        break
    if not text:
        continue
    try:
        result, _history = run_with_decisions(agent, text, settings, ask_a_person, context=Context(user_id=user_id))
        print("Assistant:", messages_of(result)[-1].content)
    except Exception as error:  # a guardrail or a failure: say it plainly, and keep the program alive
        print(f"Assistant: I could not do that ({type(error).__name__}: {error})")
