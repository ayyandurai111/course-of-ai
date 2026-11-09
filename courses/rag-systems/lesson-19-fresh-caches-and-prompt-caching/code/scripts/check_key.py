# check_key.py: run this once to see that your key and the model work.
from rag import llm

print(llm.chat([{"role": "user", "content": "Reply with the single word: ready"}], max_tokens=20))
