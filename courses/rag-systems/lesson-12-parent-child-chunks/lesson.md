# Lesson 12: Parent-Child Chunks

Goal: Search with small chunks, but answer with the whole section they came from.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

An app uses very small chunks.

> **Question:** Can I return a used tent?
> **Answer:** Used tents: see conditions.

The conditions are in the next sentence, which was not sent.

Teacher note: Ask: "Why do you think the answer is cut short?" Then STOP. A good answer: The small chunk matched well but is too short to answer from. If it is wrong, give this hint: "Think about what was sent to the model." and ask: "Where is the rest of that section?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Search small, answer big. Cut each section into small **child** chunks and search those. Each child keeps a link to its **parent**, the whole section, and the prompt shows the parent.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "What is searched, and what is sent to the model?" A) Parents are searched, children are sent  B) Children are searched, their parents are sent  C) Both are searched and sent  D) Only parents, for both
Teacher note: The answer is B: Children are searched, their parents are sent. Then STOP. If the pick is wrong, give this hint: "Small pieces match precisely." and ask: "Which of the two is better for matching a question?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A developer has a problem with chunk size. Small chunks match a question very precisely. But a small chunk is too short for the model to answer well. Big chunks give the model enough to read, but they match less precisely because they hold many ideas.

So use both. Cut each section into small child chunks, and search those. Each child also stores its parent: the whole section. When a child matches, the prompt shows the parent. If two children share a parent, it is shown once.

**Small chunks find. Big chunks answer.**

### How parent and child work together
When you build the index, each section is cut into small children (here 120 characters). Each child is saved with a link to its parent, the whole section. At question time, search runs over the children only. For each match, the app swaps the child for its parent. If two children share a parent, the parent is sent once.

### Choosing the sizes
Children should be small enough to hold one idea. Parents should be big enough to hold the full answer, but not so big that they fill the prompt. A very long section makes a very long parent, which costs more and adds noise.

### When to use it
It works well for long documents where each section tells one story, such as policies and manuals. For short notes it adds little.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
parents = {"tents": "Used tents: see conditions. Clean and dry, within 60 days."}
children = [("Used tents: see conditions.", "tents"),
            ("Clean and dry, within 60 days.", "tents")]

for child, parent in children:
    if "Used" in child:
        print("matched:", child)
        print("sent:   ", parents[parent])
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Only the first child holds 'Used', but the whole parent section is sent. If the guess is wrong, give this hint: "Look at what the second print looks up." and ask: "Which text does parents[parent] give?" If wrong again, explain kindly and let them run it.

Expected output:

```text
matched: Used tents: see conditions.
sent:    Used tents: see conditions. Clean and dry, within 60 days.
```

## Stage 4: Break

Now both children of one section match.

```python
parents = {"tents": "Used tents: clean and dry, within 60 days."}
matches = ["tents", "tents"]

context = []
for parent in matches:
    context.append(parents[parent])

print("sections sent:", len(context))
```

It prints:

```text
sections sent: 2
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Check before you add." and ask: "How can the loop tell that this section is already in the list?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    context.append(parents[parent])
```

With:

```python
    if parents[parent] not in context:
        context.append(parents[parent])
```

Fixed output:

```text
sections sent: 1
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why send a shared parent only once?" Then STOP. A good answer: A repeat adds cost and noise but no new information. If it is wrong, give this hint: "Think about what the second copy tells the model." and ask: "Does reading the same section again add a fact?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Follow-up Questions". Its goal is: "Make a chat work, so a short follow-up like "And for shoes?" is understood." Promise nothing beyond that.
