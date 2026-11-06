# Your turn: Lesson 18

Ask your teacher to change the pairs in `scripts/cache_demo.py` to 3 pairs from your own documents: one with the same meaning, and two with opposite or different meanings but similar words (for example two numbers, or "before" and "after").

Test it: run `python scripts/cache_demo.py` and write down the three scores.

Think: what threshold would separate your pairs, and is there a safe value at all?

A good result: you can point at a pair that a low threshold would answer wrongly.

Your agent can now: reuse answers for questions with the same meaning, with a threshold you tuned on your own questions.
