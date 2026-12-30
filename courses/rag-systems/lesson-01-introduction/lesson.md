# Lesson 1: Introduction

Goal: Know what RAG is, why it matters and who this course is for. Then get your computer ready and tell your teacher what documents you want your app to answer questions about.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A shop's assistant gets a question from a customer. It has never seen the shop's rules.

> **Question:** How many days do I have to return a tent to your shop?
> **Answer:** You have 30 days.

The real rule is 60 days, and the assistant sounded completely sure.

Teacher note: Ask: "Why do you think the assistant gave a wrong answer so confidently?" Then STOP. A good answer: It never read this shop's rules, and a model is built to give an answer, so it guessed. If it is wrong, give this hint: "Think about where the model's knowledge comes from, and when." and ask: "Was your shop's rule page part of the text the model learned from?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

The model was not lying. It only knows the text it read before it was made. RAG (Retrieval-Augmented Generation) does not ask it to remember your documents: the app finds the right page and puts it next to the question.

    Question → Find the right page → Give it to the model → Answer from that page

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "What does RAG change?" A) The model itself, by training it again  B) The text that goes into the model  C) The customer's question, by shortening it  D) The answer, by editing it afterwards
Teacher note: The answer is B: The text that goes into the model. Then STOP. If the pick is wrong, give this hint: "The model is the same before and after." and ask: "If the model stays the same, what is left that the app can change?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

Teach the parts in the order below, in plain, simple words, completely and in detail, with no code.

**Has an AI ever answered you with full confidence, and the answer was wrong?**

Here is a small example. A developer asks a smart AI model: "How many days do I have to return a tent to our shop?" The model has never seen the shop's rules. It does not say "I do not know". It says "30 days" in a calm voice. The real rule is 60 days.

The model was not lying. It learned from text it read before it was made, and your shop's rules were not in that text. A model is built to give an answer, so it guesses.

### What RAG is
RAG means Retrieval-Augmented Generation. The idea is simple: do not ask the model to remember your documents. Let it read the right pages first.

    Question → Find the right pages → Give them to the model → Answer from those pages

A model takes text in and gives text out. RAG only changes the text that goes in: your question, plus the right pages from your documents. It is the same model with much better answers. The answer can also point to the page it came from, so you can check it.

### Why it matters
Companies and people have their own documents: return rules, HR policies, product manuals, study notes. A model does not know them. Training a model again every time a document changes is slow and costly. So many AI products today use RAG instead: a helper for a shop's customers, a bot that answers staff questions about company rules, a search over a pile of manuals. People who can build this are in demand.

Now the honest part. A basic RAG demo can be built in an afternoon. Many demos fall apart in real use: they find the wrong pages, make up answers, run slowly, cost too much, or show private data to the wrong person. The rare skill is making RAG correct, measured and safe. That is what this course teaches.

### Who this course is for
This course is for developers, and for anyone with a pile of documents they wish they could ask questions to.

- You learn each part by solving its problem: you guess, run a short program, and fix it yourself.
- You need Python 3, a basic laptop and some curiosity. A free key from NVIDIA is needed only if you also build the full app with real models.
- It is not for training or fine-tuning a model from scratch.

### What you will build
By the end you know how to build an app that answers questions from your own documents, shows where each answer came from, and keeps working when things go wrong. The course grows in six parts:

1. **Read your documents** (the lessons from Loading Documents to Vector Store)
2. **Find the right pieces and answer with proof** (the lessons from Retrieve and Answer to Reranking)
3. **Make it better** (the lessons from Contextual Chunks to Query Expansion)
4. **Measure it** (the lessons Measure Retrieval and Measure Answers)
5. **Make it fast and cheap** (the lessons from Caching Layers to Rate Limits, Cost and Speed)
6. **Handle hard cases and make it safe** (the lessons from Agentic RAG to Observability and Capstone)

Each lesson is about 12 minutes and adds one ability.

### The full app with real models (only if the learner asks)
- A free key comes from https://build.nvidia.com (sign in with a free account and choose Get API Key). It starts with `nvapi-`. Never paste it in chat.
- The course uses Mistral Large 4 (`mistralai/mistral-large-4-1t-a52b`, page: https://build.nvidia.com/mistralai/mistral-large-4-1t-a52b) as the language model. It also reads pictures. The embedding model is Nemotron 3.5 Embed 1B (`nvidia/nemotron-3.5-embed-1b`).
- Free hosted models are for testing. At the time of writing, about 40 requests per minute was reported. Check https://build.nvidia.com, because limits can change.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
pages = {
    "returns": "Tents can be returned within 60 days.",
    "shipping": "Orders arrive in 2 to 4 days.",
}

def model(prompt):
    return "60 days" if "60 days" in prompt else "30 days (a guess)"

question = "How long can I return a tent?"
page = pages["returns"]
print("without page:", model(question))
print("with page:   ", model(page + " " + question))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The first call sees only the question, so the toy model guesses. The second also sees the page. If the guess is wrong, give this hint: "Look at what text each call sends to the model." and ask: "Does the first call contain the words '60 days' anywhere?" If wrong again, explain kindly and let them run it.

Expected output:

```text
without page: 30 days (a guess)
with page:    60 days
```

## Stage 4: Break

This app finds the right page, and still answers wrong.

```python
pages = {"returns": "Tents can be returned within 60 days."}

def model(prompt):
    return "60 days" if "60 days" in prompt else "30 days (a guess)"

question = "How long can I return a tent?"
page = pages["returns"]
prompt = question
print("found page:", page)
print("answer:", model(prompt))
```

It prints:

```text
found page: Tents can be returned within 60 days.
answer: 30 days (a guess)
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The page was found. Check what was actually sent." and ask: "Which variable does the model receive, and what is inside it?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
prompt = question
```

With:

```python
prompt = page + " " + question
```

Fixed output:

```text
found page: Tents can be returned within 60 days.
answer: 60 days
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why did the answer become right?" Then STOP. A good answer: Because the right page was put into the text the model reads. If it is wrong, give this hint: "Think about what the model could see the second time." and ask: "What was in the prompt that was not there before?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "What Is RAG, and When Not to Use It". Its goal is: "See a model guess without your document, answer correctly with it, and know when RAG is the wrong tool." Promise nothing beyond that.
