# safety/fence.py  (Lesson 10: the agent may only touch files inside the workspace)
import os

from minihar import config


def safe_path(path):
    """Return the real path inside the workspace, or raise an error if it is not allowed."""
    root = os.path.realpath(config.WORKSPACE)
    full = os.path.realpath(os.path.join(root, path))  # follows links, so a link cannot lead outside
    if full != root and not full.startswith(root + os.sep):
        raise ValueError(
            f"'{path}' is outside the workspace folder. "
            "Use a path inside the workspace, for example '.'."
        )
    name = os.path.basename(full)
    if name.startswith(".env") or name.endswith(".pem") or name.startswith("id_rsa"):
        raise ValueError(f"'{path}' is blocked because it may hold secrets.")
    return full
