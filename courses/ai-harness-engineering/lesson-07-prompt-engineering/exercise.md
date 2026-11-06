# Your turn: Prompt Engineering for Agents

Your agent needs its own prompt for its real job. Decide what a good answer from YOUR agent looks like: how long, what shape, what tone. Tell your teacher.

Ask your teacher to write `prompts/reviewer.md` (or a name that fits your goal) with: sections in tags, a reason for each rule, what to do instead of what not to do, and one example. The answer format must describe the good answer you decided on.

Run it with:

    MINIHAR_PROMPT=prompts/reviewer.md python scripts/run.py "Review the files in the workspace folder."

(On Windows, set the variable on its own line first: `set MINIHAR_PROMPT=prompts/reviewer.md`.)

Think: which rule in the prompt can point to a real failure it fixes? If a rule cannot, it should go.

Your agent can now: follow a clear prompt that lives in a file, and you can switch prompts without changing code.
