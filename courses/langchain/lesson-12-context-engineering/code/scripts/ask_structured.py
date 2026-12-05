"""ask_structured.py: an agent that answers with a checked Answer object.
Try: python scripts/ask_structured.py "Where is the function total_value defined, and what does it return?" """
import sys

from mylc import config
from mylc.agent import build_agent

question = " ".join(sys.argv[1:]) or "Which Python file in the workspace is the longest?"
agent = build_agent(structured=True)
result = agent.invoke(
    {"messages": [{"role": "user", "content": question}]},
    config={"recursion_limit": config.RECURSION_LIMIT},
)

data = result.get("structured_response")  # None if the model never produced one
if data is None:
    print("No structured answer came back. Last message:\n", result["messages"][-1].content)
    sys.exit(1)

print(data.model_dump_json(indent=2))

# Because it is DATA, your program can check it. Do the files the agent names really exist?
for path in data.files_used:
    exists = (config.WORKSPACE / path).is_file()
    print(f"- {path}: {'exists' if exists else 'DOES NOT EXIST (the agent made it up)'}")
