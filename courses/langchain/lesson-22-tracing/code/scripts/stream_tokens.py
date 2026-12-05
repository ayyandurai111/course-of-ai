"""stream_tokens.py: show the answer WHILE it is written (event streaming, the recommended way).
Try: python scripts/stream_tokens.py "Which Python files are in the workspace, and what does each one do?" """
import sys

from mylc.agent import build_agent
from mylc.streaming import text_of

question = " ".join(sys.argv[1:]) or "Which Python files are in the workspace, and what does each one do?"
agent = build_agent()
payload = {"messages": [{"role": "user", "content": question}]}

if hasattr(agent, "stream_events"):
    stream = agent.stream_events(payload, version="v3")  # a run object with typed projections
    for message in stream.messages:  # one message stream for each model call
        wrote = False
        for delta in message.text:  # the text, in small pieces, as it arrives
            print(delta, end="", flush=True)
            wrote = True
        if wrote:
            print()
else:  # an older LangChain without event streaming: the classic way
    for token, _metadata in agent.stream(payload, stream_mode="messages"):
        print(text_of(token.content), end="", flush=True)
    print()
