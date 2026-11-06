# Your turn: Lesson 10

Ask your teacher to fetch 20 candidates and rerank them to the best 4, with a safe fallback if the reranker fails.

Test it: ask one question, then set `RERANK_URL` to a wrong address and ask again. Tell your teacher what message you saw and whether you still got an answer.

Think: when you have only 5 chunks in total, is a reranker worth the extra call?

A good result: with the right address, answers come from reranked sources; with the wrong one, you see a "rerank failed" note and still get an answer.

Your agent can now: pick the best chunks with a reranker and fall back safely when it fails.
