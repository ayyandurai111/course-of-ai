# studio_files.py: the files agent, exposed as a variable named `agent` so that `langgraph dev` and LangSmith Studio can load it.
# Do not pass a checkpointer here: the Agent Server manages saving by itself.
from mylc.agent import build_agent

agent = build_agent()
