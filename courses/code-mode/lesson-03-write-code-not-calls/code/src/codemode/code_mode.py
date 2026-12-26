# code_mode.py  (Lesson 3: the model writes code, we run it)
import json

from codemode import config, llm, runner, tools
from codemode.direct_loop import assistant_message
from codemode.meter import Meter

MAX_STEPS = 8

# The model reads this list of functions the way a person reads a short manual.
API_TEXT = '''\
def list_orders(page: int = 1) -> dict:
    """20 orders per page. Returns {"page", "pages", "orders": [...]}. Each order has id, customer_id, status, created, items, total, note."""
def get_order(order_id: int) -> dict:
    """One order by id."""
def list_customers(page: int = 1) -> dict:
    """20 customers per page. Returns {"page", "pages", "customers": [...]}. Each has id, name, email, city, joined."""
def get_customer(customer_id: int) -> dict:
    """One customer by id: id, name, email, city, joined."""
def list_products() -> list:
    """All products: id, name, price."""
def get_product(product_id: int) -> dict:
    """One product by id: id, name, price."""
'''

SYSTEM = f"""You answer questions about a shop. You have ONE tool: execute_code.
Write Python and pass it to execute_code. Inside your code you can call these functions directly:

{API_TEXT}
Rules:
- The functions return normal Python data (dicts and lists). Loop over them, filter them, add them up.
- Do ALL the work in code. Use print() to show only the few values you need. Never print whole lists.
- You see only what the code prints. If the code fails you get the error: fix it and run again.
- When you have the answer, reply in plain text without calling a tool."""

CODE_TOOL = {
    "type": "function",
    "function": {
        "name": "execute_code",
        "description": "Run Python code that may call the shop functions. Returns whatever the code printed with print().",
        "parameters": {
            "type": "object",
            "properties": {"code": {"type": "string", "description": "Python code to run"}},
            "required": ["code"],
        },
    },
}


def run_code_mode(goal, meter=None, verbose=True):
    meter = meter or Meter()
    counted = {}
    for name, fn in tools.FUNCTIONS.items():  # count every real tool call the code makes
        def wrapped(*a, __fn=fn, **kw):
            meter.tool_calls += 1
            return __fn(*a, **kw)
        counted[name] = wrapped

    messages = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": goal}]
    for step in range(1, MAX_STEPS + 1):
        reply = llm.client.chat.completions.create(
            model=config.MODEL, max_tokens=1500, extra_body=config.NO_THINKING,
            tools=[CODE_TOOL], messages=messages,
        )
        meter.add_usage(reply)
        message = reply.choices[0].message
        messages.append(assistant_message(message))
        if not message.tool_calls:
            return message.content or ""

        for call in message.tool_calls:
            try:
                code = json.loads(call.function.arguments or "{}")["code"]
            except Exception:
                messages.append({"role": "tool", "tool_call_id": call.id, "content": "Error: send JSON like {\"code\": \"...\"}"})
                continue
            if verbose:
                print(f"--- step {step}: the model wrote this code ---\n{code}\n")
            output = runner.run_code(code, counted)
            if verbose:
                print(f"--- what the code printed ---\n{output}\n")
            messages.append({"role": "tool", "tool_call_id": call.id, "content": output})
    return "Stopped: too many steps."
