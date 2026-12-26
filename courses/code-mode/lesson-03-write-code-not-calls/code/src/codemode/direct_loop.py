# direct_loop.py  (Lesson 2: the normal way, one tool call at a time)
import json

from codemode import config, llm, tools
from codemode.meter import Meter

MAX_STEPS = 30


def assistant_message(message):
    """Turn the model's answer into a plain message we can store and send back."""
    out = {"role": "assistant", "content": message.content or ""}
    if message.tool_calls:
        out["tool_calls"] = [
            {"id": c.id, "type": "function", "function": {"name": c.function.name, "arguments": c.function.arguments}}
            for c in message.tool_calls
        ]
    return out


def run_direct(goal, meter=None, verbose=True):
    """The model asks for one tool at a time. EVERY result goes back into the conversation."""
    meter = meter or Meter()
    messages = [{"role": "user", "content": goal}]
    for step in range(1, MAX_STEPS + 1):
        reply = llm.client.chat.completions.create(
            model=config.MODEL, max_tokens=1000, extra_body=config.NO_THINKING,
            tools=tools.TOOL_SCHEMAS, messages=messages,
        )
        meter.add_usage(reply)
        message = reply.choices[0].message
        messages.append(assistant_message(message))
        if not message.tool_calls:
            return message.content or ""

        for call in message.tool_calls:
            name = call.function.name
            try:
                args = json.loads(call.function.arguments or "{}")
                output = json.dumps(tools.FUNCTIONS[name](**args))
            except Exception as e:  # the model gets the error text and can try again
                output = f"Error: {e}"
            meter.tool_calls += 1
            if verbose:
                print(f"step {step}: {name}({call.function.arguments}) -> {len(output)} characters")
            messages.append({"role": "tool", "tool_call_id": call.id, "content": output})
    return "Stopped: too many steps."
