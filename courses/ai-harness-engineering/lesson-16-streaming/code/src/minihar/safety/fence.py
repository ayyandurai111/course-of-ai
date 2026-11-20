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
    if looks_secret(full, root):
        raise ValueError(f"'{path}' is blocked because it may hold secrets.")
    return full


# A second net for secrets that land inside the workspace (the real protection is the fence: your own .env stays outside).
SECRET_FOLDERS = {".ssh", ".aws", ".gnupg", ".git"}


def looks_secret(full, root):
    parts = os.path.relpath(full, root).lower().split(os.sep)
    name = parts[-1]
    return bool(SECRET_FOLDERS & set(parts)) or name in (".netrc", ".npmrc") or name.startswith((".env", "id_rsa", "id_ed25519")) or name.endswith((".pem", ".key"))
