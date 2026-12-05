"""approve.py: an agent that must ask you before it writes or deletes a file.
Try: python scripts/approve.py        (it makes scratch.txt and deletes it: you decide each step)
Flag: --auto approve|reject   decide every action without asking (for tests)"""
import argparse
import json

from mylc import config
from mylc.memory.short_term import thread_config
from mylc.middleware.approval import approve, build_approval_agent, describe_action, edit, messages_of, reject, run_with_decisions

parser = argparse.ArgumentParser()
parser.add_argument("task", nargs="*")
parser.add_argument("--auto", choices=["approve", "reject"])
args = parser.parse_args()
task = " ".join(args.task) or "Create a file called scratch.txt that contains the word hello, then delete scratch.txt."


def ask_a_person(action):
    print(f"\nThe agent wants to run: {describe_action(action)}")
    if args.auto:
        print(f"  (auto: {args.auto})")
        return approve() if args.auto == "approve" else reject("Rejected automatically.")
    choice = input("  approve / edit / reject ? ").strip().lower()
    if choice.startswith("a"):
        return approve()
    if choice.startswith("e"):
        new_args = json.loads(input("  new arguments as JSON, for example {\"path\": \"other.txt\"}: "))
        return edit(action["name"], new_args)
    return reject(input("  why? (the agent will read this) ") or "The user rejected this action.")


agent = build_approval_agent()
result, history = run_with_decisions(agent, task, {**thread_config("approval-1"), "recursion_limit": config.RECURSION_LIMIT}, ask_a_person)
print("\nAnswer:", messages_of(result)[-1].content)
print(f"Decisions made: {len(history)}")
