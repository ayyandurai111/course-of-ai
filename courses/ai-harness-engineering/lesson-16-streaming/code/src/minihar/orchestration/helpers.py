# orchestration/helpers.py  (Lesson 9: what a helper agent is)
# A helper is the same loop as the lead agent, started with a fresh messages list.
# This file says what makes it different: its tools, its instructions, its step limit, and the
# ask_helper tool the lead uses to start one. (The function that runs a helper, run_helper,
# stays in loop.py, next to the loop it starts.)

HELPER_TOOLS = {"list_files", "read_file", "search_text"}  # read-only
HELPER_MAX_STEPS = 6
HELPER_SYSTEM = (
    "You are a helper. Do only the task you are given. Use the tools to look "
    "at files. Finish with a short answer of at most 8 lines, and give a file "
    "name for every fact."
)

ASK_HELPER = {
    "type": "function",
    "function": {
        "name": "ask_helper",
        "description": (
            "Give a self-contained reading task to a helper that has its own fresh "
            "context. Use it when a task needs reading many files, so your own "
            "context stays small. The helper can only read files, and it returns a "
            "short answer (at most 8 lines). Write the task in full: say what to "
            "look at, what to find out, and what to return, because the helper "
            "cannot see your conversation."
        ),
        "parameters": {
            "type": "object",
            "properties": {"task": {"type": "string", "description": "The full task for the helper"}},
            "required": ["task"],
        },
    },
}
