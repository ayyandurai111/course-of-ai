# Lesson 13: Follow-up Questions

Goal: Make a chat work, so a short follow-up like "And for shoes?" is understood.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A customer chats with the shop's app.

> **Question:** And for shoes?
> **Answer:** Shoes come in many sizes.

The question before was: How long do I have to return a tent?

Teacher note: Ask: "Why do you think the app talked about sizes?" Then STOP. A good answer: The follow-up has no meaning alone, so search did not know it was about returns. If it is wrong, give this hint: "Read only the second question." and ask: "Which word about returning is in 'And for shoes?'" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Add a **rewrite** step. Before searching, the model reads the last 3 turns and rewrites the follow-up as a question that makes sense alone, and we search with that. It costs one extra model call.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "What should 'And for shoes?' become after a tent return question?" A) How long do I have to return shoes?  B) Shoes  C) And for shoes, please?  D) How long do I have to return a tent?
Teacher note: The answer is A: How long do I have to return shoes?. Then STOP. If the pick is wrong, give this hint: "Keep the topic, change the item." and ask: "What was the customer asking about, and which item now?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
history = ["How long do I have to return a tent?"]

def rewrite(question):
    if question.startswith("And for "):
        item = question[len("And for "):-1]
        return history[-1].replace("a tent", item)
    return question

print(rewrite("And for shoes?"))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The last question is reused with the new item in place of the tent. If the guess is wrong, give this hint: "Follow replace: what is swapped for what?" and ask: "What is the value of item here?" If wrong again, explain kindly and let them run it.

Expected output:

```text
How long do I have to return shoes?
```

## Stage 4: Break

The customer changes the topic, and the old topic leaks in.

```python
history = ["How long do I have to return a tent?"]

def rewrite(question):
    return history[-1] + " " + question

print(rewrite("Do you ship to Canada?"))
```

It prints:

```text
How long do I have to return a tent? Do you ship to Canada?
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "A clear question should come back unchanged." and ask: "Which questions in this chat really need the history?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    return history[-1] + " " + question
```

With:

```python
    if not question.startswith("And "):
        return question
    return history[-1] + " " + question
```

Fixed output:

```text
Do you ship to Canada?
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why leave a clear question unchanged?" Then STOP. A good answer: Mixing in old turns changes what is searched and can give a wrong answer. If it is wrong, give this hint: "Think about what the search would look for." and ask: "Would a tent question help find shipping to Canada?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Query Expansion". Its goal is: "Search with several rewordings of a question, or with an invented answer, to find more." Promise nothing beyond that.
