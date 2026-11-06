---
name: find-todos
description: Finds TODO and FIXME comments in the files of a folder and lists them with file names and line numbers. Use when the person asks what is left to do, what is unfinished, or where the TODO notes are.
---

# Finding TODO notes

1. If the person only wants a number, run scripts/count_todos.py with run_skill_script('find-todos', 'count_todos.py'). The person will be asked before it runs. Give them the numbers it prints.
2. Otherwise search for the text TODO with search_text, then search for FIXME.
3. List each match as file:line and a few words. Do not read whole files.
4. If there are no matches, say so clearly. Do not invent any.
5. Keep the answer under 10 lines. If there are more matches, say how many were left out.
