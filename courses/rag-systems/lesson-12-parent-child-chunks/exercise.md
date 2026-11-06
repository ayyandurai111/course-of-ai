# Your turn: Lesson 12

Ask your teacher to index small child chunks that point to their whole parent section, with a flag `--parent`.

Test it: delete `var/rag.db`, build with `--parent`, and ask one question. Then delete `var/rag.db`, build without it, and ask the same question. Tell your teacher which answer has more useful detail.

Think: what could go wrong if your sections are very long?

A good result: with `--parent` the model sees the whole section and the answer includes details that the small chunk alone did not hold.

Your agent can now: search small chunks and answer from their bigger parent sections.
