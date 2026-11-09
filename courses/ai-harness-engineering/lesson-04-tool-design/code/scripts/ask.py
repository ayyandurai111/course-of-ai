# ask.py: ask the same question twice, once without and once with the list of files.
import os

from minihar import config, llm

question = "How many Python files are in the workspace folder?"

print("WITHOUT the file list:")
print(llm.ask(question))

files = "\n".join(sorted(os.listdir(config.WORKSPACE)))
print("\nWITH the file list:")
print(llm.ask(question, "Files in the workspace folder:\n" + files))
