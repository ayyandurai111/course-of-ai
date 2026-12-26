# agent.py  (Lesson 8: choose the mode)
# One front door. Pick "direct", "code", or "auto" and let a simple rule choose.
from codemode import registry as registry_module
from codemode.code_mode import run_code_mode
from codemode.direct_loop import run_direct

SMALL_TOOL_SET = 3  # at or below this many tools, plain tool calling is usually the simpler choice


def choose_mode(registry):
    """A starting rule, not a law: few tools -> direct calls. Many tools -> Code Mode. Measure before you trust it."""
    return "direct" if len(registry.tools) <= SMALL_TOOL_SET else "code"


def run(goal, mode="auto", registry=None, meter=None, verbose=True, trace=None):
    registry = registry or registry_module.shop_registry()
    if mode == "auto":
        mode = choose_mode(registry)
    if mode == "direct":
        return run_direct(goal, meter, verbose, registry=registry)
    if mode == "code":
        return run_code_mode(goal, meter, verbose, registry=registry, trace=trace)
    raise ValueError("mode must be direct, code or auto")
