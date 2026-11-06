# Your turn: Skills in Practice: Writing, Testing, and Trusting

Test and protect the skill you made in the "Skills: Teaching Your Agent New Know-How" lesson.

First, trust. Ask your teacher to show you your skill's files. Read them yourself. Then run `python scripts/skills.py approve <your-skill>` and type y only if you would be happy to have a stranger's agent run it. Then change one word in the skill and see that the agent stops using it, until you approve it again.

Second, test. Together with your teacher, write four questions: two that should load your skill (in different words) and two that should not. Ask your teacher to add them to `src/minihar/evals/fixtures.py` as tasks (and run `python scripts/make_evals.py` again), using the `loaded_skill` and `no_skill` checks. Run the evals. Does your skill load every time? If not, change the description first.

Third, think about risk. Look at your goal. Which legs of the lethal trifecta does your agent have now, with its skills and tools? What is the one skill or tool you would never install from a stranger, and why?

Your agent can now: learn new know-how as small skills, load them only when needed, and refuse any skill that you did not read and approve.
