"""tool_calls.py: ONE round of tool use, done by hand. This is the loop an agent runs for you (next lesson).
Try: python scripts/tool_calls.py "Where in the workspace folder is the function total_value defined?" """
import sys

from langchain.messages import HumanMessage, ToolMessage

from mylc.models import get_model
from mylc.tools import TOOLS

question = " ".join(sys.argv[1:]) or "Which Python files are in the workspace folder?"
tools_by_name = {t.name: t for t in TOOLS}

# bind_tools returns a model that sends the tool definitions along with every call.
model = get_model(temperature=0).bind_tools(TOOLS)

messages = [HumanMessage(question)]
ask = model.invoke(messages)
print("The model asked for these tool calls:")
for call in ask.tool_calls:  # each call is a dict with 'name', 'args' and 'id'
    print("  ", call)
if not ask.tool_calls:
    print("   (none: the model answered in text)\n" + str(ask.content))
    sys.exit(0)

messages.append(ask)  # keep the model's own message in the list
for call in ask.tool_calls:
    result = tools_by_name[call["name"]].invoke(call["args"])  # YOUR code runs the tool, not the model
    print(f"\nRan {call['name']}({call['args']}) and got:\n{result[:300]}")
    messages.append(ToolMessage(content=result, tool_call_id=call["id"]))  # the id links result to call

final = model.invoke(messages)  # the model reads the results and writes its answer
print("\nThe model's answer:\n" + str(final.content))
if final.tool_calls:
    print("\n(It wants to call more tools. Doing that again and again until it is done is a LOOP: next lesson.)")
