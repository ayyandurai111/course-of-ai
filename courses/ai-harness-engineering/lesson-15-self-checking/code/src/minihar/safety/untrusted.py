# safety/untrusted.py  (mark text from tools as data, not instructions)

# Text from these tools is instructions the person installed, so it is not wrapped as untrusted data.
INSTRUCTION_TOOLS = {"load_skill"}


def wrap_untrusted(name, text):
    return f'<tool_output tool="{name}">\n{text}\n</tool_output>'
