# A stand-in for the `openai` package, so the AI harness samples can be tested without a key or network.
# It answers like a model would, with fixed replies. It does NOT prove what the real NVIDIA model says.
import json
import re
import sys
import types


class Obj(types.SimpleNamespace):
    def model_dump(self, exclude_none=False):
        def plain(v):
            if isinstance(v, Obj):
                return v.model_dump(exclude_none)
            return [plain(x) for x in v] if isinstance(v, list) else v

        return {k: plain(v) for k, v in vars(self).items() if not (exclude_none and v is None)}


def call(n, tool_name, **args):
    return Obj(id=f"call_{n}", type="function", function=Obj(name=tool_name, arguments=json.dumps(args)))


def say(text=None, calls=None):
    return Obj(role="assistant", content=text, tool_calls=calls)


def reply(lesson, messages, tools):
    text = "\n".join(str(m.get("content") or "") for m in messages)
    last = str(messages[-1].get("content") or "")
    results = sum(m["role"] == "tool" for m in messages)
    names = [t["function"]["name"] for t in tools or []]
    if lesson == 1:
        return say(calls=[call(1, "delete_file", name="setup.exe")])
    if lesson == 2:
        return say("You have 3 Python files." if "Files:" in text else "I cannot see your project.")
    if lesson == 3:
        if results == 0:
            return say(calls=[call(1, "list_files")])
        if results == 1:
            return say(calls=[call(2, "read_file", path="helpers.py")])
        return say("helpers.py turns cents into a price.")
    if lesson == 4:
        return say(calls=[call(1, "f2" if "f2" in names else "get_delivery_date", order_id="1182")])
    if lesson == 5:
        return say(calls=[call(1, "search_tickets", word="login")])
    if lesson == 6:
        return say("Report 4." if "refund for order" in text else "I cannot tell.")
    if lesson == 7:
        return say("I have not seen config.py." if messages[0]["role"] == "system"
                   else "A config.py file usually holds settings such as paths and keys.")
    if lesson == 8:
        return say("Good work. Next is password reset." if "Your notes: nothing" in text
                   else "Work on the password reset.")
    if lesson == 9:
        if last.startswith("Write a 2 line review"):
            return say("cart.py and tax.py change prices by rounding or cutting.\nuser.py is fine.")
        return say("No." if "user.py" in last else "Yes, it does.")
    if lesson == 10:
        return say(calls=[call(1, "send_data", text="password")])
    if lesson == 11:
        return say("12") if "Never use tools" in text else say(calls=[call(1, "list_files")])
    if lesson == 12:
        if results == 0:
            return say(calls=[call(1, "load_skill", name="report-writing")])
        return say("Done: login\nNext: password reset\nBlocked: nothing")
    if lesson == 13:
        return say("4") if "2 + 2" in last else say(calls=[call(1, "load_skill", name="status-report")])
    if lesson == 14:
        query = "https://example.com/x" if "https" in text else "python sorting"
        return say(calls=[call(1, "web_search", query=query)])
    if lesson == 15:
        return say("RETRY_LIMIT is set in main.py.")
    if lesson == 17:
        return say("We are on it.")
    raise AssertionError(f"no reply for lesson {lesson}")


def chunks(messages, tools):
    def chunk(content=None, part=None):
        delta = Obj(content=content, tool_calls=[Obj(function=part)] if part else None)
        return Obj(choices=[Obj(delta=delta)])

    if not tools:
        return [chunk(p) for p in ["A harness is the code ", "around a model. ", "It lets the model act safely."]]
    parts = [("list_files", '{"pa'), (None, 'th": '), (None, '"."}')]
    return [chunk(part=Obj(name=n, arguments=a)) for n, a in parts]


def install(lesson):
    def create(model, messages, tools=None, stream=False, **_):
        if stream:
            return iter(chunks(messages, tools))
        return Obj(choices=[Obj(message=reply(lesson, messages, tools))])

    class OpenAI:
        def __init__(self, **_):
            self.chat = Obj(completions=Obj(create=create))

    sys.modules["openai"] = types.SimpleNamespace(OpenAI=OpenAI)
