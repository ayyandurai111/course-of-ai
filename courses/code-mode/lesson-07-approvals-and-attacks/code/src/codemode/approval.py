# approval.py  (Lesson 7: a person decides)
# An "approver" is any function that takes (tool_name, args) and returns True or False.
import json


def ask_in_terminal(name, args):
    """Show exactly what is about to happen and wait for a person to type y or n."""
    print("\n" + "=" * 60)
    print(f"The model's code wants to run:  {name}")
    print(json.dumps(args, indent=2))
    print("=" * 60)
    return input("Allow this? [y/N] ").strip().lower() == "y"


def deny_all(name, args):
    return False


def allow_all(name, args):
    return True
