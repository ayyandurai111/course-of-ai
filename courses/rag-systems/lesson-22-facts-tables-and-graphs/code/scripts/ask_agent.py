# ask_agent.py: ask with the routing agent. Usage: python ask_agent.py "Compare the tent return rule with the shoe return rule"
import sys

from rag.agents import agent

result = agent.agent_answer(" ".join(sys.argv[1:]) or "Compare the tent return rule with the shoe return rule")
print(result["answer"])
print(f"\nroute: {result['route']}   chunks used: {len(result['chunks'])}")
