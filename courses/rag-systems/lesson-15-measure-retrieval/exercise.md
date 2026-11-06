# Your turn: Lesson 15

Ask your teacher to help you build your own test set: 8 to 10 real questions about your documents, each with the file that answers it. Write the questions yourself, in the words your users would use.

Test it: run `python scripts/eval_retrieval.py` and write down hit@4 and MRR. Then ask your teacher to change one setting (for example the chunk size) and run it again.

Think: which question was a MISS, and why did search not find the right file?

A good result: you have two scores written down, from before and after one change.

Your agent can now: measure retrieval with hit@k and MRR on your own questions.
