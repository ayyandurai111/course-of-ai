# middleware/approval.py: ask a person before a risky tool runs (human-in-the-loop).
# When the agent wants to call a tool that needs approval, the run PAUSES (an "interrupt") and its state is saved by
# the checkpointer. Your program shows the request, collects a decision, and RESUMES the same thread.
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langgraph.types import Command

from mylc.agent import build_agent
from mylc.memory.short_term import make_checkpointer, thread_config
from mylc.tools import RISKY_TOOLS, TOOLS


def make_hitl():
    """interrupt_on maps a tool name to its rule. A list of allowed decisions means: pause and ask.
    False means: no pause, run it. Tools that are not listed run without a pause too."""
    ask = {"allowed_decisions": ["approve", "edit", "reject"]}
    return HumanInTheLoopMiddleware(
        interrupt_on={"write_file": ask, "delete_file": ask, "list_files": False, "read_file": False, "search_text": False}
    )


def build_approval_agent(checkpointer=None, **options):
    """The checkpointer is REQUIRED for interrupts, because the paused state has to be saved somewhere."""
    return build_agent(
        tools=TOOLS + RISKY_TOOLS,
        middleware=[make_hitl()],
        checkpointer=checkpointer or make_checkpointer(),
        **options,
    )


# ---- the three decisions a person can give, in the shape LangChain expects ----
def approve() -> dict:
    return {"type": "approve"}


def reject(message: str = "The user rejected this action.") -> dict:
    return {"type": "reject", "message": message}  # the message goes back to the model as the reason


def edit(name: str, args: dict) -> dict:
    return {"type": "edit", "edited_action": {"name": name, "args": args}}  # run THIS instead


def describe_action(action: dict) -> str:
    arguments = ", ".join(f"{key}={value!r}" for key, value in action["args"].items())
    return f"{action['name']}({arguments})"


def pending_actions(snapshot) -> list:
    """The actions waiting for a decision. They sit inside the interrupts of the saved state."""
    actions = []
    for interrupt in getattr(snapshot, "interrupts", None) or []:
        value = getattr(interrupt, "value", None) or {}
        actions.extend(value.get("action_requests", []))
    return actions


def messages_of(result) -> list:
    """invoke returns a dict (or, in newer versions, an object that holds it in .value)."""
    return getattr(result, "value", result)["messages"]


def run_with_decisions(agent, text: str, config: dict, decide, max_rounds: int = 5, **invoke_kwargs):
    """Run the agent. While it pauses, ask decide(action) for each waiting action, and resume.
    invoke_kwargs (for example context=Context(user_id="asha")) are passed to every invoke call.
    Returns (final result, list of (action, decision) pairs)."""
    result = agent.invoke({"messages": [{"role": "user", "content": text}]}, config, **invoke_kwargs)
    history = []
    for _ in range(max_rounds):
        actions = pending_actions(agent.get_state(config))
        if not actions:
            break
        decisions = []
        for action in actions:  # one decision per action, in the SAME ORDER
            decision = decide(action)
            history.append((action, decision))
            decisions.append(decision)
        result = agent.invoke(Command(resume={"decisions": decisions}), config, **invoke_kwargs)
    return result, history
