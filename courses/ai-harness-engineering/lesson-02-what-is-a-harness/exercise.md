# Your turn: What Is a Harness?

We build your agent together. You decide, and your teacher builds each part and explains it.

Think about your own agent (your goal). When you ask a model for help with this job, what do you do by hand? For example: "I run the tests and paste the error." Just tell your teacher your idea in one or two sentences. Your teacher writes `example.md` with a few more things like it, and marks each one as a tool (an action), part of the loop (when to stop or repeat), or context (what to show the model). You only skim it and say what is missing.

Then ask your teacher to change `scripts/ask.py` to ask a different question about the workspace folder, for example "Which file in the workspace folder is the longest?". Run it with `python scripts/ask.py`. Can the model answer with the file list alone? What extra thing would you have to show it? (The answer is `inventory.py`, but the model can only know that if you show it the files.)

A good result: the example file lists real actions from your own work, and you notice that some questions need more than file names.

Your agent can now: ask the model a question, and answer better when you show it your files.
