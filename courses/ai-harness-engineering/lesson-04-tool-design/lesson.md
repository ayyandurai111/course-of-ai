# Lesson 4: Tool Design

Goal: Write tools that a model uses well, because the model only sees a name, a description and the inputs.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A developer builds an agent to answer questions about customer orders. Her `get_order` tool returns everything the database knows: forty fields, including internal codes and a long list of past events. First tests look fine. Then orders with many events arrive, and the agent starts giving wrong delivery dates. The model is not broken.

Teacher note (question): What would you change about the tool?
Teacher note (hint): Think of reading forty fields to find one date, with nobody telling you which field it is.
Teacher note (answer): Return only the few fields that matter, with clear names, and explain them in the description.

## Concept

Each result was so long that the important facts were buried, and the tool description never said which field holds the delivery date. A tool is an action the model can ask for. Your code runs it, and the result goes back into the messages list.

The model never sees your code. It sees three things: a name, a description, and a list of inputs. A tool is a prompt in disguise.

**Return what the model needs, not what your database has.** A tool result goes into the messages list, where it costs money at every step. Her fix: six fields with clear names, and a description that explains what each one means.

### Go deeper (only if the learner asks)
Read this tool the way the model reads it: name `search`, description "Searches.", one input `q`. Searches what? Files? The web? A database? What should `q` look like: one word, a sentence, a regular expression? What comes back? When should the model use it, and when not? The model knows none of them, so it guesses, and guessing is where agents go wrong.

Anthropic's engineering post "Writing effective tools for agents — with agents" (September 2025) says a tool is a contract between normal software, which always behaves the same way, and a model, which does not. Design tools for the model, not just as wrappers around your old functions, and test them with real tasks.

**Fewer, better tools.** It is tempting to turn every function into a tool. Each extra tool is one more thing the model must read and choose between. You might start with `list_users`, `list_events`, `create_event` and `check_free_time`. To book one meeting the model must call three or four of them in order and carry results between calls. Ask: what job is the model trying to do, and can one tool do the whole job?

**Say what it does, when to use it, and when not to.** Compare "Reads a file." with "Read one text file and return its content. Use list_files first if you are not sure of the path. Long files are cut off, and the end of the result says how much was cut." The second is longer and every sentence helps. Input names matter too: `path` is better than `p`. If a value needs a certain format, show an example.

**Return what the model needs, not what your database has.** A tool result is for the model, and it goes into the messages list where it costs money at every step. Trim it. Return a name, not a long internal id, unless the model must use the id later. If a result could be very large, cut it off and say so: "Cut off: 8,000 more characters." Without that note the model may think it has seen everything and answer with full confidence.

**Keep risky tools apart.** Some tools only look, like reading a file. Others change things, like deleting one. Do not mix them in one tool with a "mode" input. Keep `read_file` and `delete_file` separate, so your safety code ("Safety and Sandboxing") can treat them differently, for example by asking a person before any delete.

Teacher note (question): Which tool will a model use better? A) `search`: "Searches." B) `find_files`: "Finds files whose name contains a word. Returns up to 20 paths." C) `f1`: "Helper." D) `do_it`: "Does everything."
Teacher note (hint): The model reads only name, description and inputs. Then ask instead: "Which one could a new teammate use without asking you a question?"
Teacher note (answer): B. A clear description removes guessing.

## Code

Compare what the model would have to read before and after trimming.

```python
row = {"f%02d" % i: "internal-code" for i in range(38)}
row["created"] = "2026-03-01"
row["delivery_date"] = "2026-03-09"

def get_order(full):
    if full:
        return row
    return {"delivery_date": row["delivery_date"]}

print(len(get_order(True)), "fields,", len(str(get_order(True))), "chars")
print(len(get_order(False)), "field,", get_order(False))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
40 fields, 968 chars
1 field, {'delivery_date': '2026-03-09'}
```

Teacher note (question): How many fields does the first line report, and what does the second line show?
Teacher note (hint): Count the generated fields plus the two added ones.
Teacher note (answer): 40 fields; then 1 field with the delivery date.

## Break

Second problem: the agent asks for a file that does not exist. The error says nothing useful, so the model has no next step and gives up.

```python
files = ["helpers.py", "inventory.py", "main.py"]

def read_file(path):
    if path not in files:
        return "Error 2"
    return "contents of " + path

def fake_model(result):
    for name in files:
        if name in result:
            return read_file(name)
    return "I give up."

print(fake_model(read_file("inventroy.py")))
```

Output of the broken code:

```text
I give up.
```

Teacher note (question): Rewrite the error line (1 to 3 lines) so the model can recover.
Teacher note (hint): What would you want to be told: what went wrong, and what else?
Teacher note (answer): Say which file is missing and list the files that exist.

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-        return "Error 2"
+        return f"No file at '{path}'. Files here: {', '.join(files)}"
```

Teacher note (output after the fix):
```text
contents of helpers.py
```

## Wrap

Every error message is a hint: say what went wrong and what to try. Most teams do not want to rewrite the same tools for every agent. Next, "MCP and Integrations": write a tool once and let any agent use it.

### Go deeper (only if the learner asks)
**Make errors useful.** Compare `Error: [Errno 2] No such file or directory: 'nothing.txt'` with `No file at 'nothing.txt'. Files in '.': helpers.py, inventory.py, main.py`. The second gives the model what it needs for the next step. Every error message is a hint: say what went wrong and what to try.

Teacher note (question): In one line: why is an error message part of your prompt?
Teacher note (hint): Who reads the error?
Teacher note (answer): The model reads it and chooses its next step from it.
