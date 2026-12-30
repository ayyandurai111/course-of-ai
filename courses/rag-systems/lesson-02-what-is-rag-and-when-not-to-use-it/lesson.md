# Lesson 2: What Is RAG, and When Not to Use It

Goal: See a model guess without your document, answer correctly with it, and know when RAG is the wrong tool.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team's helper has a RAG index of the shop handbook.

> **Question:** Summarise the whole handbook for me.
> **Answer:** The handbook says tents can be returned within 60 days.

That is one rule, not a summary.

Teacher note: Ask: "Why do you think the helper answered with only one rule?" Then STOP. A good answer: Retrieval gave the model only one matching piece, but a summary needs the whole document. If it is wrong, give this hint: "Think about how much of the handbook the model was shown." and ask: "If you read only one page of a book, can you summarise the book?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

RAG has three steps. **Retrieve** finds the right pieces, **Augment** puts them into the prompt, **Generate** writes the answer from them. It is an open-book exam: the answer is only as good as the pages on the desk. So RAG is the wrong tool when the question needs every page.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Which job is a poor fit for plain RAG?" A) Finding the return rule in many documents  B) Answering from one manual among hundreds  C) Summarising one whole long report  D) Finding which policy covers tents
Teacher note: The answer is C: Summarising one whole long report. Then STOP. If the pick is wrong, give this hint: "Look for the job that needs more than a few pieces." and ask: "Which of these needs every page of a document?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A team builds a helper for their shop. A customer asks: "How many days do I have to return a tent?" The model answers "30 days". The real rule says 60 days. The model was not lying. It only knows what it read during training, it never read this shop's rules, and so it guessed.

### Retrieve, Augment, Generate
RAG has three steps. **Retrieve**: find the right pieces of your documents. **Augment**: put those pieces into the prompt. **Generate**: the model writes the answer from them.

**RAG gives the model the right pages at question time.**

### When not to use RAG
- The documents are tiny. Just paste them all into the prompt. That is what the first example does.
- The question needs the whole document, like "summarise this". Retrieved pieces miss the rest.
- You want the model to learn a skill or a style. That is fine-tuning (more training), not RAG.
- The data changes every second, like stock prices. Ask a database instead.

### How the three steps fit together
Think of an open-book exam. The model is the student. **Retrieve** is finding the right page in the book. **Augment** is putting that page on the desk next to the question. **Generate** is writing the answer while looking at the page.

A student who cannot find the right page still writes a poor answer. This is the main weak point of RAG: the answer is only as good as the pages that were found.

### What RAG does not do
RAG does not teach the model a new skill. It does not make the model always right, because the model can still misread a page. And it does not remove the need to check. Each lesson in this course makes one of these weak points stronger.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
docs = ["Tents: return within 60 days.",
        "Shoes: return within 30 days.",
        "Gift cards: no returns."]

def retrieve(question):
    words = question.lower().split()
    return [d for d in docs if any(w in d.lower() for w in words)]

question = "tents return"
found = retrieve(question)
prompt = " ".join(found) + " Question: " + question
print("retrieved:", len(found))
print(prompt)
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: All three lines contain the letters 'return' (the gift card line says 'returns'), so all three are retrieved, even the ones about other things. If the guess is wrong, give this hint: "A piece matches when any word of the question appears inside it." and ask: "Does the gift card line contain the letters 'return'?" If wrong again, explain kindly and let them run it.

Expected output:

```text
retrieved: 3
Tents: return within 60 days. Shoes: return within 30 days. Gift cards: no returns. Question: tents return
```

## Stage 4: Break

Now someone asks for a summary.

```python
docs = ["Tents: return within 60 days.",
        "Shoes: return within 30 days.",
        "Gift cards: no returns."]

def context_for(question):
    words = question.lower().split()
    found = [d for d in docs if any(w in d.lower() for w in words)]
    return found

print(len(context_for("summarise everything about gift cards and the rest")), "of", len(docs))
```

It prints:

```text
1 of 3
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "A summary should not search at all." and ask: "For a question that starts with 'summarise', which pieces should be returned?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    words = question.lower().split()
```

With:

```python
    if question.startswith("summarise"):
        return docs
    words = question.lower().split()
```

Fixed output:

```text
3 of 3
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why must a summary skip retrieval here?" Then STOP. A good answer: A summary needs the whole document, and retrieval returns only some pieces. If it is wrong, give this hint: "Think about what gets left out." and ask: "What happens to the pieces that did not match?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Loading Documents". Its goal is: "Read text, Markdown, web pages and PDFs into clean text, where every piece remembers its file and page." Promise nothing beyond that.
