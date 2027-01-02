# Lesson 13: Follow-up Questions

Goal: Make a chat work, so a short follow-up like "And for shoes?" is understood.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A customer chats with the shop's app.

> **Question:** And for shoes?
> **Answer:** Shoes come in many sizes.

The question before was: How long do I have to return a tent?

Teacher note: Ask, as an optional guess from everyday sense: "Why might the app talk about shoe sizes?" A) It searched without knowing the question before  B) It only knows sizes  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Add a **rewrite** step. Before searching, the model reads the last 3 turns and rewrites the follow-up as a question that makes sense alone, and we search with that. It costs one extra model call.

For example, after a tent return question, "And for shoes?" becomes "How long do I have to return shoes?".

To rewrite "And for shoes?", your app has to remember what was asked before. A list is enough.

    history = []

    def to_search(question):
        if not history:
            return question                      # first question, no extra call
        turns = "\n".join(history[-3:])
        return ask(f"Earlier questions:\n{turns}\nFollow-up: {question}\n"
                   "Rewrite it to make sense alone. Keep it unchanged if it "
                   "already does. Reply with the question only.").strip()

For each new question:

    standalone = to_search(question)
    print("searching for:", standalone)
    history.append(standalone)

Saving the rewritten question helps the next follow-up. Keep one `history` for each chat, or one customer's topic leaks into another's question.

Teacher note: Teach the text above first. Then ask: "What should 'And for shoes?' become after a tent return question?" A) How long do I have to return shoes?  B) Shoes  C) And for shoes, please?. Then STOP. The answer is A. If wrong, give this hint: "Keep the topic, change the item." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A customer asks: "How long do I have to return a tent?" Then: "And for shoes?" Alone, the second question has no meaning. Search finds nothing useful, because "and for shoes" does not say what is being asked.

The fix is a rewrite step. Before searching, the model reads the last 3 turns of the chat and rewrites the follow-up as a standalone question: "How long do I have to return shoes?" We search with that one. If the question is already clear, it stays the same.

**Search needs a question that makes sense alone.**

It costs one extra model call per follow-up.

### What the rewrite sees
The model gets the last 3 turns of the chat and the new question. It writes back one standalone question. "And for shoes?" after a tent question becomes "How long do I have to return shoes?" If the question already makes sense alone, it comes back unchanged.

### Limits
It costs one extra model call for every follow-up. The rewrite can be wrong, for example when the topic changed and the model mixes the old topic into the new question. It looks only at the last 3 turns, so something said ten turns ago is lost. The app prints "searching for:" so you can see the rewrite and spot mistakes.

## Stage 3: Code

Run this with the same setup as lesson 1: `openai` installed and `NVIDIA_API_KEY` set.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])

MODEL = os.environ.get("NVIDIA_MODEL", "mistralai/mistral-large-4-1t-a52b")

def ask(prompt):
    reply = client.chat.completions.create(
        model=MODEL, messages=[{"role": "user", "content": prompt}])
    return reply.choices[0].message.content

history = ["How long do I have to return a tent?"]
follow_up = "And for shoes?"

turns = "\n".join(history[-3:])
standalone = ask(f"Earlier questions:\n{turns}\nFollow-up: {follow_up}\n"
                 "Rewrite the follow-up as one question that makes sense alone. Reply with it only.")

print("TYPED:", follow_up)
print("SEARCH WITH:", standalone)
```

How to read it:

- `history[-3:]` keeps only the last 3 turns.
- The model rewrites the follow-up.
- The app searches with the new question.

Teacher note: Show the program and "How to read it". Ask: "How many model calls does one follow-up cost before the search?" Then STOP. The answer: One, for the rewrite. If wrong, give this hint: "Count the calls to `ask`." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
TYPED: And for shoes?
SEARCH WITH: How long do I have to return shoes?
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why rewrite a follow-up question before searching?" Then STOP. A good answer: The follow-up does not make sense alone, so the search needs the full question. If it is wrong, give this hint: "What would a search for only those words find?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Query Expansion". Its goal is: "Search with several rewordings of a question, or with an invented answer, to find more." Promise nothing beyond that.
