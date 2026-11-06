# safety/gate.py  (reads pass, everything else asks a person)
import os

DENIED_MESSAGE = (
    "The person did not allow this action. Do not try it again. Tell them what "
    "you wanted to do and ask what to do instead."
)


def is_read_only(tool):
    ann = getattr(tool, "annotations", None)
    return bool(ann and ann.read_only_hint)


def ask_person(name, args):
    if os.environ.get("MINIHAR_NONINTERACTIVE"):
        return False  # no person is there, so risky actions are denied
    answer = input(f"Allow {name}({args})? [y/N] ")
    return answer.strip().lower() == "y"
