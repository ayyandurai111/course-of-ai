# prompts.py  (Lesson 7: the system prompt lives in a file)
from minihar import config


def load_system():
    return config.PROMPT_PATH.read_text(encoding="utf-8").strip()


SYSTEM = load_system()
