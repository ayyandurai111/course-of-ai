# context.py  (Lesson 6: control what the model sees)
TOKEN_LIMIT = 8000  # start trimming above this many input tokens
KEEP_RESULTS = 2    # always keep the newest results in full


def clear_old_results(messages, keep=KEEP_RESULTS):
    """Replace the content of older tool results with a short note."""
    results = [m for m in messages if m["role"] == "tool"]
    for m in results[:-keep]:
        m["content"] = "[old result removed to save space]"
