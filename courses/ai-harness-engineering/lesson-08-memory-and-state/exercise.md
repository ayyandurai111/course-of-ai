# Your turn: Memory and State

Notes are free text. A task list needs more structure. Ask your teacher to add three tools to your agent's server: `add_task(text)`, `complete_task(id)` and `list_tasks()`. They keep their data in `var/tasks.json`, next to the notes.

Tell your teacher the rules you want: each task gets a number so the agent can refer to it; if `complete_task` gets an id that does not exist, the error lists the ids that do exist (the the "Tool Design" lesson habit); `list_tasks` is marked as a tool that only reads.

Test it: ask your agent to plan three small jobs for your goal, then finish one, then close the program and start it again. Are the tasks still there?

Your agent can now: remember notes and a task list between runs.
