# Lesson 7: Prompt Engineering for Agents

Goal: Write instructions an agent follows well, and keep them healthy over months.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A developer fixes her agent one failure at a time, adding a rule each time. "Never read more than three files." Later: "Always read every file that could matter." Then "Keep answers very short", and later "Always explain your reasoning in full." After a month there are sixty rules, and she cannot tell which rule causes which behavior.

Teacher note (question): How would you clean this up so it does not happen again?
Teacher note (hint): Some rules fight each other. What would you want to know about each rule?
Teacher note (answer): Give the prompt a clear shape, state a reason for each rule, and remove rules that fix nothing.

## Concept

Each time it does something wrong, she adds a rule to the system prompt. Some clash. The agent behaves in odd ways, and she cannot tell which rule causes which behavior.

Her prompt has become a junk drawer. A good agent prompt has a few parts: a **role**, **how to work**, a few **rules, each with a reason**, the **answer format**, and two or three short **examples** that differ from each other.

When the model knows why, it can make good choices in cases you did not think of.

### Go deeper (only if the learner asks)
When people say "the prompt" they usually mean the system prompt, the standing instructions at the start of every call. But your agent reads several pieces of writing: the system prompt, the goal, the description of every tool ("Tool Design"), the tasks you hand to helper agents ("Multi-Agent"), and the notes it loads from memory. The habits here apply to all of them.

Prompts for an agent differ from prompts for a chat. The agent reads its prompt again on every step, so every extra line costs tokens. The prompt must guide many choices over many steps, not one answer. And it must work when something surprising happens, because a long run always meets surprises.

Anthropic's prompting guide suggests this check: show your prompt to such a person, and if they would be confused, the model will be too.

Give the reason behind a rule. "Keep answers short." is weaker than "Keep answers under five lines, because the person reads them on a phone." When the model knows why, it can make good choices in cases you did not think of. A user asks for a long list? The model that knows about the phone screen might offer a short summary first.

Say what to do, not only what to avoid. "Do not use bullet points" points away from something; "Write in plain sentences, like a short email" describes the result you want. And be direct about actions: say "change this file", not "you could change this file". Some newer models follow your wording quite literally, so a polite hint may be treated as only a hint.

**Examples** are one of your strongest tools. A few good ones teach format, tone and detail better than a paragraph of description. Anthropic's guide suggests three to five when consistency matters, wrapped in tags like `<example>` so they are not mistaken for instructions. But models copy details from examples, including accidental ones. If your only example is a long answer with bullet points, you will get long answers with bullet points. Make examples that differ from each other and look like typical cases.

**Shape.** A clear shape is easier for the model to read and for you to edit. Tags such as `<role>` and `<how_to_work>` help the model tell instructions from background and from the data it works on. They are not magic and the names are your choice, but be consistent. A short role sentence ("You help a person understand the files in this folder") focuses behavior better than a long list of traits.

**Height.** Anthropic's context engineering post describes a "right altitude". For advice about long files: "Be careful with files." is too high, because it assumes the model knows what you mean. A rule such as "If a file ends in .py and has more than 200 lines, read only its first 100 lines, unless..." is too low: brittle, and nobody wants to maintain it. "Read only what you need. Long files are cut off, so use search_text to find the part you want before you read the whole file." gives a principle and a hint, and leaves the model room to decide. Aim for that.

Teacher note (question): Which rule is best? A) "Keep answers short." B) "Keep answers under five lines, because the person reads them on a phone." C) "Do not be long." D) "Be good at answering."
Teacher note (hint): Which one tells the model what to do when something unexpected happens? Then ask instead: "Which rule would let a new teammate decide a case you never mentioned?"
Teacher note (answer): B. It says what to do and why.

## Code

A prompt can be built from parts, so each part is easy to change.

```python
role = "You help a person understand the files in this folder."
rules = [("Keep answers under five lines", "they read on a phone")]

lines = ["<role>" + role + "</role>"]
for rule, why in rules:
    lines.append(f"- {rule}, because {why}.")

print("\n".join(lines))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
<role>You help a person understand the files in this folder.</role>
- Keep answers under five lines, because they read on a phone.
```

Teacher note (question): Write down what you expect the two printed lines to look like.
Teacher note (hint): The second line joins the rule and its reason with one word.
Teacher note (answer): The role in tags, then "- Keep answers under five lines, because they read on a phone."

## Break

Second problem: months later the prompt is growing again. Every rule should point to a failure it fixed. If it cannot, remove it.

```python
rules = [
    ("If you cannot find something, say so", "invented a file name"),
    ("Never read more than three files", ""),
    ("Explain your reasoning in full", ""),
]

def build(rules):
    return [rule for rule, fixed in rules]

for rule in build(rules):
    print("-", rule)
```

Output of the broken code:

```text
- If you cannot find something, say so
- Never read more than three files
- Explain your reasoning in full
```

Teacher note (question): Change 1 line in build so only rules that fixed a real failure stay.
Teacher note (hint): The second item in each pair says what failure it fixed.
Teacher note (answer): Add `if fixed` to the list comprehension.

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-    return [rule for rule, fixed in rules]
+    return [rule for rule, fixed in rules if fixed]
```

Teacher note (output after the fix):
```text
- If you cannot find something, say so
```

## Wrap

Treat prompts like code. But a prompt only lasts for one run. Next, "Memory and State": how an agent remembers across runs and across days.

### Go deeper (only if the learner asks)
A prompt is written for a particular model, and providers publish different prompting guides for newer models. A rule that worked around one model's weakness may do nothing on the next one, or even cause problems. When you change models, test your prompt again ("Evaluation") and try removing rules. A good prompt is often shorter after a model upgrade.

Treat prompts like code. A prompt that matters should live in a file, under version control, not buried in a string. Change one thing at a time, and keep a short note for each change: what failed, what you changed, how you checked. For example: "v2: Added 'If you cannot find something, say so.' Why: the agent invented a file name on test 4. Check: ran the five questions again, test 4 passes." Every rule should be able to point to a failure it fixed. If it cannot, remove it. And do not tune your prompt until your own five test questions pass and then stop. Try new questions too.

Teacher note (question): In one line: why give a reason with a rule?
Teacher note (hint): What can the model do with a case the rule did not name?
Teacher note (answer): The reason lets it decide well in cases you did not think of.
