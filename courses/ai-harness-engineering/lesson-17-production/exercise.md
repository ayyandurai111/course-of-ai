# Your turn: Production, Deployment, and the Future

The `save_note` tool from the "Memory and State" lesson adds a line every time it is called, so a repeated call writes the same note twice. Ask your teacher to change `add_note` in `src/minihar/memory.py` so that if the same note text is already in the last twenty lines of the notes file, it returns "Already saved." and writes nothing.

Then think, and tell your teacher what you find: what else in your agent would not be safe to repeat? Look at every tool that changes something, and at what happens when a job restarts from a checkpoint. Ask your teacher to fix the ones that matter.

Look at your `my-harness` folder: you started with a model that could only read and write text. Now you have an agent for YOUR goal, with a loop, good tools, a connection to servers, managed context, a clear prompt, memory, helpers, a fence, tests, a trace, skills with a lock, rules that always run, an answer check, a live stream, and a worker that survives a crash. This is the last lesson, and you built all of it with your teacher.

Your agent can now: run for other people while you are not watching.
