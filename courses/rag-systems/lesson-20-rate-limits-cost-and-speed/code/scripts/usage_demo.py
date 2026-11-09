# usage_demo.py: does the provider cache a long, identical prompt start (the "prefix")?
# Provider prompt caching is the provider's own feature. Not every provider or model supports it.
# Look at the usage numbers: some providers show a "cached_tokens" count on the second call.
from rag import llm
from rag import pipeline

long_rules = pipeline.SYSTEM * 40  # a long prefix that stays the same on every call
for question in ["Say the word one.", "Say the word two."]:
    llm.chat([{"role": "system", "content": long_rules}, {"role": "user", "content": question}], max_tokens=10)
    print(llm.last_usage)
