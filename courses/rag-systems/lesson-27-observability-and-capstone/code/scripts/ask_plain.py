# ask_plain.py: the same question, first without and then with the document.
import sys

from rag import llm
from rag import config

question = sys.argv[1] if len(sys.argv) > 1 else "How many days do I have to return a tent?"

print("--- Without the document (the model guesses) ---")
print(llm.chat([{"role": "user", "content": question}]))

print("\n--- With the document pasted in ---")
document = open(config.DATA_DIR / "refund-policy.md", encoding="utf-8").read()
prompt = f"Answer using only this document.\n\nDocument:\n{document}\n\nQuestion: {question}"
print(llm.chat([{"role": "user", "content": prompt}]))
