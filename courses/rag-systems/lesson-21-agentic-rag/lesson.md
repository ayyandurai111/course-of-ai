# Lesson 21: Agentic RAG

Goal: Let the app decide how to search, and say "I don't know" when it still finds nothing.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A customer asks a question that needs two facts.

> **Question:** Compare the tent return rule with the shoe return rule.
> **Answer:** Tents can be returned within 60 days.

The shoes are missing.

Teacher note: Ask: "Why do you think half the answer is missing?" Then STOP. A good answer: Plain RAG searched once with the whole question and found only the tent rule. If it is wrong, give this hint: "Count the searches, and count the facts needed." and ask: "Can one search be sure to bring both rules?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

An **agent** decides how to search. **Route**: none, single or multi. **Plan**: split a multi question into simple ones. **Grade**: do the chunks really answer it? If not, rephrase and search again. Every decision is a model call, so use it only where plain RAG fails.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "What should an agent do with 'hello'?" A) Search three times  B) Route it as none and just chat  C) Split it into two questions  D) Say it does not know
Teacher note: The answer is B: Route it as none and just chat. Then STOP. If the pick is wrong, give this hint: "Not every message needs documents." and ask: "Is there a fact to look up in 'hello'?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A customer writes: "Compare the tent return rule with the shoe return rule." Plain RAG searches once. It may find the tent rule and miss the shoes. A greeting like "hello" does not need a search at all.

### Route, plan, check
An agent makes small decisions before it answers. **Route:** none (just chat), single (one lookup) or multi (several facts). **Plan:** for multi, split the question into 2 or 3 simple ones. **Grade:** do the chunks found really answer the question? If not, rephrase and search again, at most `MAX_STEPS = 3` times. If still nothing, say "I don't know". This is called failing closed.

**Every decision is a model call, so an agent costs more, is slower, and has more ways to fail. Use it only where plain RAG gets answers wrong.**

### An example, step by step
The question: "Compare the tent return rule with the shoe return rule."
Route: multi, because it needs two facts.
Plan: two small questions, "tent return rule" and "shoe return rule".
Search: each small question is searched.
Grade: do the chunks really answer it? If not, rephrase and search again, up to 3 times.
Answer: from all the chunks together, or "I don't know" if the facts are not there.

### When not to use it
For simple questions, plain RAG is faster and cheaper. Use an agent for comparisons and for questions with several parts.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
docs = {"tent": "60 days", "shoe": "30 days"}

def plan(question):
    return [word for word in docs if word in question.lower()]

parts = plan("Compare the tent rule with the shoe rule")
print("route:", "multi" if len(parts) > 1 else "single")
for part in parts:
    print(part, "->", docs[part])
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Both words appear, so the route is multi and each part is looked up on its own. If the guess is wrong, give this hint: "plan keeps every document name found in the question." and ask: "How many of the two keys appear in the question?" If wrong again, explain kindly and let them run it.

Expected output:

```text
route: multi
tent -> 60 days
shoe -> 30 days
```

## Stage 4: Break

Ask about something that is not there, and watch the loop. A safety line stops it.

```python
MAX_STEPS = 3
docs = {"tent": "60 days"}
found, tries = None, 0

while not found:
    tries += 1
    found = docs.get("kayak")
    if tries == 10:
        print("safety stop: the loop never ends")
        break

print("tries:", tries)
print(found or "I don't know")
```

It prints:

```text
safety stop: the loop never ends
tries: 10
I don't know
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The loop needs a second reason to stop." and ask: "Which value counts the attempts, and what is its limit?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
while not found:
```

With:

```python
while not found and tries < MAX_STEPS:
```

Fixed output:

```text
tries: 3
I don't know
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why must the loop have a limit?" Then STOP. A good answer: Some facts are not in the documents, so without a limit it searches forever and costs money. If it is wrong, give this hint: "What if the answer does not exist?" and ask: "Will searching again create the fact?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Facts, Tables and Graphs". Its goal is: "Search table rows, and answer questions that need two facts joined together." Promise nothing beyond that.
