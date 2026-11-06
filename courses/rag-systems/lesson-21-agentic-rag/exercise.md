# Your turn: Lesson 21

Ask your teacher to print the sub-questions that the agent makes for a multi route.

Test it: ask a comparison question from your own documents with `python scripts/ask_agent.py`. Then ask the same question with `python scripts/ask.py`. Which answer is better, and what did the agent cost in extra calls?

Think: which of your real questions truly need an agent, and which are fine with plain RAG?

A good result: you can say, with one example, when the agent helped and when it only added delay.

Your agent can now: route a question, split it into parts, check what it found, and refuse when nothing is found.
