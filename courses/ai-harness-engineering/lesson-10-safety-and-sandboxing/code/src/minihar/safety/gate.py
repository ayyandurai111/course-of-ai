# safety/gate.py  (Lesson 10: reads pass, everything else asks a person)
DENIED_MESSAGE = (
    "The person did not allow this action. Do not try it again. Tell them what "
    "you wanted to do and ask what to do instead."
)


def is_read_only(tool):
    ann = getattr(tool, "annotations", None)
    return bool(ann and ann.read_only_hint)


def ask_person(name, args):
    answer = input(f"Allow {name}({args})? [y/N] ")
    return answer.strip().lower() == "y"
