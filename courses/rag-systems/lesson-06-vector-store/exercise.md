# Your turn: Lesson 6

Ask your teacher to index your own documents and run a search with one of your 3 questions from lesson 1.

Check: run `python scripts/build_index.py`, then `python scripts/search_demo.py "your question"`. The top result should come from the right file.

Think: when you search something that is not in your documents, what do the scores look like? How could an app know the results are useless?

A good result: the right chunk is in the top 3 for your question.

Your agent can now: store chunks with vectors in a file and find the closest ones by meaning.
