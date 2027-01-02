# Lesson 2: What Is RAG, and When Not to Use It

Goal: See a model guess without your document, answer correctly with it, and know when RAG is the wrong tool.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team's helper has a RAG index of the shop handbook.

> **Question:** Summarise the whole handbook for me.
> **Answer:** The handbook says tents can be returned within 60 days.

That is one rule, not a summary.

Teacher note: Ask, as an optional guess from everyday sense: "Why might it give only one rule?" A) It was shown only a small part of the handbook  B) It dislikes long answers  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

RAG has three steps. **Retrieve** finds the right pieces, **Augment** puts them into the prompt, **Generate** writes the answer from them. It is an open-book exam: the answer is only as good as the pages on the desk. So RAG is the wrong tool when the question needs every page.

For example, if a search picks 1 line out of a 3-line handbook, a summary made from it misses the other 2.

Teacher note: Teach the text above first. Then ask: "Which job is a poor fit for plain RAG?" A) Finding the return rule in many documents  B) Answering from one manual among hundreds  C) Summarising one whole long report. Then STOP. The answer is C. If wrong, give this hint: "Look for the job that needs more than a few pieces." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A team builds a helper for their shop. A customer asks: "How many days do I have to return a tent?" The model answers "30 days". The real rule says 60 days. The model was not lying. It only knows what it read during training, it never read this shop's rules, and so it guessed.

### Retrieve, Augment, Generate
RAG has three steps. **Retrieve**: find the right pieces of your documents. **Augment**: put those pieces into the prompt. **Generate**: the model writes the answer from them.

**RAG gives the model the right pages at question time.**

### When not to use RAG
- The documents are tiny. Just paste them all into the prompt. Then no search is needed.
- The question needs the whole document, like "summarise this". Retrieved pieces miss the rest.
- You want the model to learn a skill or a style. That is fine-tuning (more training), not RAG.
- The data changes every second, like stock prices. Ask a database instead.

### How the three steps fit together
Think of an open-book exam. The model is the student. **Retrieve** is finding the right page in the book. **Augment** is putting that page on the desk next to the question. **Generate** is writing the answer while looking at the page.

A student who cannot find the right page still writes a poor answer. This is the main weak point of RAG: the answer is only as good as the pages that were found.

### What RAG does not do
RAG does not teach the model a new skill. It does not make the model always right, because the model can still misread a page. And it does not remove the need to check. Each lesson in this course makes one of these weak points stronger.

## Stage 3: Code

### Setup (once)

1. Get a free key at https://build.nvidia.com (sign in, then choose Get API Key). Never paste it in chat.
2. Run `pip install openai`.
3. Set the key in your terminal. Windows PowerShell: `$env:NVIDIA_API_KEY="your-key"`. Mac or Linux: `export NVIDIA_API_KEY="your-key"`.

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

docs = ["Tents: return within 60 days.",
        "Shoes: return within 30 days.",
        "Gift cards: no returns."]

def retrieve(question):
    return [d for d in docs if d.split(":")[0].lower() in question.lower()]

question = "Can I return shoes, and by when?"
found = retrieve(question)                                   # Retrieve
prompt = "Answer from these rules only:\n" + "\n".join(found) + "\n" + question  # Augment
print("RETRIEVED:", found)
print("ANSWER:", ask(prompt))                                # Generate
```

How to read it:

- `retrieve` keeps a rule when its topic word appears in the question.
- `prompt` puts the found rules next to the question.
- `ask` sends that prompt to the model, which writes the answer.

The program above has parts that every later lesson reuses. Here is what each one does.

1. Save it as `rag.py` and run `python rag.py` in the terminal where you set the key.
2. `OpenAI(...)` makes a **client**, the object that sends your requests. The library comes from OpenAI, but `base_url` (the web address it sends to) points it at NVIDIA.
3. `os.environ["NVIDIA_API_KEY"]` reads an **environment variable**, a setting held by your terminal. So the key is never written in the file. If it is not set, you get a `KeyError`.
4. `os.environ.get("NVIDIA_MODEL", "...")` means: use that setting if it exists, or else this default. `model` says which model answers.
5. `messages` is a list of dictionaries, each with a `role` and `content`. The role `"user"` is the person's question, `"system"` is your standing instructions, and `"assistant"` is an earlier reply from the model.
6. `client.chat.completions.create(...)` sends them. The text of the reply is at `reply.choices[0].message.content`. `choices` is a list of answers, and we take the first.

What can go wrong: error 401 means the key is wrong. Error 404 usually means the model name was not found.

Teacher note: Show the program and "How to read it". Ask: "How many of the 3 rules will the model be shown?" Then STOP. The answer: One: the shoe rule, because only "shoes" is in the question. If wrong, give this hint: "Look at the word before the colon in each rule." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
RETRIEVED: ['Shoes: return within 30 days.']
ANSWER: Yes. Shoes can be returned within 30 days.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why must a summary skip retrieval here?" Then STOP. A good answer: A summary needs the whole document, and retrieval returns only some pieces. If it is wrong, give this hint: "Think about what gets left out." and ask: "What happens to the pieces that did not match?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Loading Documents". Its goal is: "Read text, Markdown, web pages and PDFs into clean text, where every piece remembers its file and page." Promise nothing beyond that.
