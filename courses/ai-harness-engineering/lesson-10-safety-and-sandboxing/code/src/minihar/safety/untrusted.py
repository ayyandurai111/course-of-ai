# safety/untrusted.py  (Lesson 10: mark text from tools as data, not instructions)


def wrap_untrusted(name, text):
    return f'<tool_output tool="{name}">\n{text}\n</tool_output>'
