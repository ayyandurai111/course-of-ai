# Lesson 7: Retrieve and Answer

Goal: Ask a question and get an answer built from the retrieved chunks, with a list of sources.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team's app answers from found chunks.

> **Question:** How long do I have to return a tent?
> **Answer:** You have 60 days.

The customer asks: says who? The app shows nothing to check.

Teacher note: Ask: "Why do you think nobody can trust this answer yet?" Then STOP. A good answer: It names no source, so a wrong answer looks the same as a right one. If it is wrong, give this hint: "How would you check the answer?" and ask: "Which file would you open?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

The app numbers the chunks it found, [1], [2], puts them in the prompt, asks the model to answer from them and mention the numbers, and then prints the list of sources from the same numbers.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Why print the sources?" A) So the model runs faster  B) So a person can open the file and check  C) So the prompt gets longer  D) So the search can skip files
Teacher note: The answer is B: So a person can open the file and check. Then STOP. If the pick is wrong, give this hint: "Think about who reads the list." and ask: "What can a person do with a file name?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

Now we join everything. The app finds the top k chunks for the question. It puts them in the prompt as numbered pieces, [1], [2], and so on. It asks the model to answer from them and to mention the numbers. After the answer, the app prints the list of sources.

### Why show sources
A person can open the file and check the answer. Without sources, a wrong answer looks the same as a right one.

**Always show the sources.**

### The prompt, piece by piece
The app builds one prompt with three parts: the rules for the model, the numbered chunks [1], [2], [3], and the question. The model reads all of it and writes the answer, mentioning the numbers it used. Then the app prints the list of sources from the same numbers.

### Choosing k
k is how many chunks you send. If it is too small, the answer may miss a fact. If it is too big, noise comes in, the prompt gets long and the cost goes up. A small number such as 3 or 4 is a good start.

### What can go wrong
If the right chunk is not in the list, the model cannot use it. If a wrong chunk is in the list, the model may use it. The model may also add words that are in no chunk. The next lessons deal with each of these problems.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
found = [("refund-policy.md", "Tents: return within 60 days."),
         ("shipping.md", "Delivery takes 2 to 4 days.")]

pieces = [f"[{n}] {text}" for n, (source, text) in enumerate(found, 1)]
print("\n".join(pieces))
print("Question: How long to return a tent?")
for n, (source, text) in enumerate(found, 1):
    print(f"source [{n}] {source}")
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Each chunk gets its number, then the question, then the sources with the same numbers. If the guess is wrong, give this hint: "The numbering starts at 1 in both loops." and ask: "What number does the first found chunk get, and which file is it?" If wrong again, explain kindly and let them run it.

Expected output:

```text
[1] Tents: return within 60 days.
[2] Delivery takes 2 to 4 days.
Question: How long to return a tent?
source [1] refund-policy.md
source [2] shipping.md
```

## Stage 4: Break

The app cites [1], but the source list points to the wrong file.

```python
files = ["shipping.md", "refund-policy.md"]
found = [("refund-policy.md", "Tents: return within 60 days.")]

print("Answer: 60 days [1]")
sources = files
for n, source in enumerate(sources, 1):
    print(f"source [{n}] {source}")
```

It prints:

```text
Answer: 60 days [1]
source [1] shipping.md
source [2] refund-policy.md
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The list should come from the chunks in the prompt, not from the folder." and ask: "Which variable holds the chunks the model really saw?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
sources = files
```

With:

```python
sources = [source for source, text in found]
```

Fixed output:

```text
Answer: 60 days [1]
source [1] refund-policy.md
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why must the source list come from the found chunks?" Then STOP. A good answer: So each number points to the text the model was actually given. If it is wrong, give this hint: "Think about what [1] refers to." and ask: "Who decided which chunk is number one?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Grounded Answers". Its goal is: "Make the app say "I don't know" when the documents do not hold the answer, instead of guessing." Promise nothing beyond that.
