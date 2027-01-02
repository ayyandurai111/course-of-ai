# Lesson 7: Prompt Engineering for Agents

Goal: Write instructions an agent follows well, and keep them healthy over months.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A developer fixes her agent one failure at a time, adding a rule each time. "Never read more than three files." Later: "Always read every file that could matter." Then "Keep answers very short", and later "Always explain your reasoning in full." After a month there are sixty rules, and she cannot tell which rule causes which behavior.

Teacher note (question): Sixty rules, and some clash. What would you guess helps? A) Add one more rule on top B) Tidy them and remove the ones that fix nothing C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Give the prompt a clear shape, state a reason for each rule, and remove rules that fix nothing.

## Concept

Each time it does something wrong, she adds a rule to the system prompt. Some clash. The agent behaves in odd ways, and she cannot tell which rule causes which behavior.

Her prompt has become a junk drawer. A good agent prompt has a few parts: a **role**, **how to work**, a few **rules, each with a reason**, the **answer format**, and two or three short **examples** that differ from each other.

When the model knows why, it can make good choices in cases you did not think of.

**Writing all the parts.** Here is how her junk drawer could look as those five parts, in one Python string. Triple quotes let a string run over many lines.

    system = """<role>You help a person understand a folder.</role>
    <how_to_work>Look at a file before you describe it.</how_to_work>
    <rules>
    - Answer in five lines or fewer, because they read on a phone.
    </rules>
    <format>Plain sentences, like a short email.</format>
    <example>Q: What is cart.py? A: It rounds the total.</example>
    <example>Q: Is there a tax file? A: I have not seen one.</example>"""

It goes in as the first message: `{"role": "system", "content": system}`.

To keep it in a file under version control, save the text as `prompt.md` and load it:

    with open("prompt.md", encoding="utf-8") as f:
        system = f.read()

`with` closes the file for you. The path is relative to the folder you run the program from. If the file is not there, you get `FileNotFoundError`. Let that stop the program: an agent with no instructions should not start.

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

A prompt built from parts, tried against no prompt at all on a real model.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

role = "You help a person understand the files in a folder."
rules = [("Answer in one line of plain text", "they read on a phone"),
         ("If you were not shown a file, say you have not seen it",
          "a guess would mislead them")]
system = "<role>" + role + "</role>\n"
system += "\n".join(f"- {rule}, because {why}." for rule, why in rules)
question = {"role": "user", "content": "What is inside config.py?"}

print("no prompt:", ask([question]).content)
print("with prompt:", ask([{"role": "system", "content": system}, question]).content)
```

How to read it:

- `role` says who the model is, and each rule carries its reason.
- `system` joins them into one system message.
- The same question is sent without and with that message.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
no prompt: A config.py file usually holds settings such as paths and keys.
with prompt: I have not seen config.py.
```

Teacher note (question): What will the model do differently with the prompt when asked about a file it never saw?
Teacher note (hint): Read the second rule.
Teacher note (answer): It should say it has not seen the file, not guess.

## Wrap

Treat prompts like code. But a prompt only lasts for one run. Next, "Memory and State": how an agent remembers across runs and across days.

### Go deeper (only if the learner asks)
A prompt is written for a particular model, and providers publish different prompting guides for newer models. A rule that worked around one model's weakness may do nothing on the next one, or even cause problems. When you change models, test your prompt again ("Evaluation") and try removing rules. A good prompt is often shorter after a model upgrade.

Treat prompts like code. A prompt that matters should live in a file, under version control, not buried in a string. Change one thing at a time, and keep a short note for each change: what failed, what you changed, how you checked. For example: "v2: Added 'If you cannot find something, say so.' Why: the agent invented a file name on test 4. Check: ran the five questions again, test 4 passes." Every rule should be able to point to a failure it fixed. If it cannot, remove it. And do not tune your prompt until your own five test questions pass and then stop. Try new questions too.

Teacher note (question): In one line: why give a reason with a rule?
Teacher note (hint): What can the model do with a case the rule did not name?
Teacher note (answer): The reason lets it decide well in cases you did not think of.
