# guarded.py  (Lesson 7: put a gate in front of every tool that changes something)
import inspect

from codemode import approval, tools_write
from codemode import registry as registry_module

MAX_WRITES = 3  # one run may change at most this many things, even if a person says yes every time


def add_write_tools(reg, approver=None, max_writes=MAX_WRITES, audit=None):
    """Return a NEW registry: all tools of `reg` plus the write tools, each behind a gate.
    `audit` is a list. Every decision is added to it, so there is a record of what was asked and answered."""
    approver = approver or approval.ask_in_terminal
    audit = audit if audit is not None else []
    out = registry_module.Registry(reg.tools.values())
    used = {"writes": 0}

    def gate(fn):
        signature = inspect.signature(fn)

        def guarded(*args, **kwargs):
            call_args = dict(signature.bind(*args, **kwargs).arguments)  # {"order_id": 5003, "reason": "..."}
            if used["writes"] >= max_writes:
                audit.append((fn.__name__, call_args, "blocked: limit"))
                raise ValueError(f"Limit reached: at most {max_writes} changes per run. Tell the user what is left to do.")
            if not approver(fn.__name__, call_args):
                audit.append((fn.__name__, call_args, "denied"))
                raise ValueError("Denied: a person said no. Do not try this again. Tell the user instead.")
            used["writes"] += 1
            audit.append((fn.__name__, call_args, "approved"))
            return fn(*args, **kwargs)
        guarded.__name__ = fn.__name__
        guarded.__doc__ = fn.__doc__
        guarded.__signature__ = signature  # so the manual still shows the real arguments
        return guarded

    for fn in tools_write.WRITE_FUNCTIONS:
        out.add(registry_module.from_function(gate(fn), risk="write"))
    return out
