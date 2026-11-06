# Your turn: Lesson 19

Ask your teacher to print the corpus version at the end of `scripts/ask.py`.

Test it: ask a question twice (second is cached). Edit one of your documents, run `python scripts/build_index.py`, and ask again. Did the version change? Did you get a fresh answer?

Think: why is it safer to change the key than to search the cache and delete old entries?

A good result: the version before and after the edit is different, and the second answer is not cached.

Your agent can now: keep caches fresh with a corpus version, and you know how provider prompt caching rewards a stable prompt start.
