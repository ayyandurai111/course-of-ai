# Lesson 14: Query Expansion

Goal: Search with several rewordings of a question, or with an invented answer, to find more.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A user types a short, rough question.

> **Question:** stuff broke, money back?
> **Answer:** I don't know.

The documents do cover it, under 'defective items' and 'refund'.

Teacher note: Ask: "Why do you think nothing was found?" Then STOP. A good answer: The question is vague and uses other words than the documents. If it is wrong, give this hint: "Compare the user's words with the document's words." and ask: "Is 'broke' the word a policy would use?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Change the question. **Multi-query**: the model writes 3 other ways to ask it, we search with all 4 and merge. **HyDE**: the model writes a short pretend answer and we search with that, because it looks more like a document.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "When do these tricks help least?" A) The question is vague  B) The question is very short  C) The question is already clear and exact  D) The user uses other words than the documents
Teacher note: The answer is C: The question is already clear and exact. Then STOP. If the pick is wrong, give this hint: "Both tricks fix a mismatch." and ask: "If the question already matches the document, what is left to fix?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A user types: "stuff broke, money back?" The documents say "defective items" and "refund". Few words match, and the question is short and vague. Two tricks help.

### Multi-query
The model writes 3 other ways to ask the same question. We search with all 4 and merge the lists with reciprocal rank fusion.

### HyDE
HyDE means hypothetical document embeddings. The model writes a short fake answer. It may be wrong, and that is fine. We search with it as a passage, because an answer looks more like a document than a question does.

**If the question does not look like the documents, change the question.**

The cost: extra model calls and more waiting. Use them for short, vague questions or when users use other words than your documents. A clear question gains nothing.

### Multi-query in more detail
The model writes 3 other ways to ask the same thing. All 4 questions are searched. The 4 result lists are merged with reciprocal rank fusion (the lesson "Hybrid Search"). A chunk that shows up in several lists rises to the top.

### HyDE in more detail
The model writes a short pretend answer. It may be wrong. We embed the pretend answer as a passage and use it to search. It works because an answer looks more like your documents, in style and in words, than a short question does. The pretend answer is used only for searching. It is never a source.

### Which one to choose
Multi-query helps when the question is vague or uses other words than your documents. HyDE helps when the question is very short. Both add model calls and waiting. If your questions are already clear, skip both.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
docs = ["defective items get a refund", "shipping takes days"]
rewordings = ["stuff broke money back", "defective product refund", "refund for damaged item"]

found = set()
for query in rewordings:
    for doc in docs:
        if set(query.split()) & set(doc.split()):
            found.add(doc)

print(len(found), sorted(found))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The first wording matches nothing, but the others share 'defective' and 'refund' with the first document. If the guess is wrong, give this hint: "A match needs one shared word." and ask: "Which wording shares a word with a document?" If wrong again, explain kindly and let them run it.

Expected output:

```text
1 ['defective items get a refund']
```

## Stage 4: Break

HyDE's pretend answer slips into the sources.

```python
pretend = "We refund broken items within 90 days."
found = ["Defective items get a refund within 60 days."]

context = [pretend] + found

for n, text in enumerate(context, 1):
    print(f"[{n}] {text}")
```

It prints:

```text
[1] We refund broken items within 90 days.
[2] Defective items get a refund within 60 days.
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The pretend answer may be wrong. It has one job only." and ask: "Is the pretend answer one of your documents?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
context = [pretend] + found
```

With:

```python
context = found
```

Fixed output:

```text
[1] Defective items get a refund within 60 days.
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why may the pretend answer never be a source?" Then STOP. A good answer: The model made it up, so it may be wrong; it is only used to search. If it is wrong, give this hint: "Who wrote that text?" and ask: "Would you show a customer a made-up rule as proof?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Measure Retrieval". Its goal is: "Give your RAG app a score for retrieval quality, so you can tell if a change helps." Promise nothing beyond that.
