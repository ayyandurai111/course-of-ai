# checkpoint.py  (Lesson 17: save the messages after every step, so a crashed job can continue)
import json
import os

from minihar import config


def _path(run_id):
    return config.RUNS_DIR / f"{run_id}.json"


def save_checkpoint(run_id, messages, next_step):
    if not run_id:
        return
    config.RUNS_DIR.mkdir(parents=True, exist_ok=True)
    data = {"next_step": next_step, "messages": messages}
    path = _path(run_id)
    tmp = str(path) + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f)
    os.replace(tmp, path)  # replace the old file in one move


def load_checkpoint(run_id, goal):
    path = _path(run_id) if run_id else None
    if path and path.is_file():
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        return data["messages"], data["next_step"]
    return [{"role": "user", "content": goal}], 1


def clear_checkpoint(run_id):
    if run_id:
        try:
            os.remove(_path(run_id))
        except FileNotFoundError:
            pass
