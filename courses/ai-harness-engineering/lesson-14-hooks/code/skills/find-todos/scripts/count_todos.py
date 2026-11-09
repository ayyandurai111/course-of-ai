# count_todos.py: counts TODO and FIXME lines in the .py, .md and .txt files of the workspace folder.
# The harness starts this script with the workspace as its current folder.
import os

counts = {"TODO": 0, "FIXME": 0}
for folder, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if not d.startswith(".")]
    for name in files:
        if name.endswith((".py", ".md", ".txt")):
            try:
                with open(os.path.join(folder, name), encoding="utf-8") as f:
                    for line in f:
                        for word in counts:
                            if word in line:
                                counts[word] += 1
            except (UnicodeDecodeError, OSError):
                continue
print(f"TODO: {counts['TODO']}, FIXME: {counts['FIXME']}")
