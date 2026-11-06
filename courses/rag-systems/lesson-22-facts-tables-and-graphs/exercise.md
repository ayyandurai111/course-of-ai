# Your turn: Lesson 22

Ask your teacher to add a table of your own (a CSV file, for example prices, schedules or a product list) to `my-rag` and rebuild the index and the graph.

Check: write one question that needs two facts joined. Ask it with and without `--graph`. Expected: the version with `--graph` answers correctly more often, and the sources show where each fact came from.

Think: which of your questions would be better answered by a database filter than by RAG?

A good result: you can point to a triple the model got wrong, and say why you still trust (or do not trust) the graph.

Your agent can now: search table rows and follow links between facts.
