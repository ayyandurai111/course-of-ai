# Your turn: Lesson 17

Ask your teacher to show the cache stats for a loop of three questions, each asked twice.

Test it: ask the same question twice and write down both times. Then ask it with a capital letter or extra spaces. Does it still hit? (The key lowercases and trims the question.)

Think: which of the six layers would save you most in your app, and how could it give a wrong answer?

A good result: the second run says `cached: exact` and the stats show hits and misses for the `embed` and `answer` layers.

Your agent can now: cache embeddings and exact answers, with a key that includes everything that changes the result.
