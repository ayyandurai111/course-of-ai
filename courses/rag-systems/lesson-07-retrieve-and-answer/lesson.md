# Lesson 7: Retrieve and Answer

Goal: Ask a question and get an answer built from the retrieved chunks, with a list of sources.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team's app answers from found chunks.

> **Question:** How long do I have to return a tent?
> **Answer:** You have 60 days.

The customer asks: says who? The app shows nothing to check.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the customer not trust the answer?" A) The app shows nothing that can be checked  B) The number 60 is too big  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

The app numbers the chunks it found, [1], [2], puts them in the prompt, asks the model to answer from them and mention the numbers, and then prints the list of sources from the same numbers.

For example, "Tents: 60 days [1]" followed by "[1] refund-policy.md" tells the reader where to look.

The numbered pieces come from the search you built in lesson 6, so here is the link between the two.

    question = "How long do I have to return a tent?"
    hits = search(embed([question], "query")[0], k=4)
    found = [(meta["source"], text) for score, text, meta in hits]

1. Embed the question as a `query`.
2. `search` returns `(score, text, meta)` rows, best first.
3. Keep the file name and text, then build the prompt and the source list from this one list, in this one order.

To show pages too, keep `meta["page"]` in the same tuple. If the store is empty, `found` is empty, so answer "I don't know" without calling the model. The model can also cite a number that does not exist, so check it (lesson 24).

Teacher note: Teach the text above first. Then ask: "Why print the sources?" A) So the model runs faster  B) So a person can open the file and check  C) So the prompt gets longer. Then STOP. The answer is B. If wrong, give this hint: "Think about who reads the list." If wrong again, give the answer kindly and go on.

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

found = [("refund-policy.md", "Tents: return within 60 days."),
         ("shipping.md", "Delivery takes 2 to 4 days.")]

context = "\n".join(f"[{n}] {text}" for n, (_, text) in enumerate(found, 1))
prompt = ("Answer from the context and cite the number, like [1].\n"
          f"{context}\nQuestion: How long do I have to return a tent?")

print("ANSWER:", ask(prompt))
for n, (source, _) in enumerate(found, 1):
    print(f"source [{n}] {source}")
```

How to read it:

- Each found chunk gets a number.
- The prompt asks the model to cite those numbers.
- The source list is printed by your code, from the same numbers.

Teacher note: Show the program and "How to read it". Ask: "Who prints the source list: the model or your program?" Then STOP. The answer: Your program, in the `for` loop. If wrong, give this hint: "Look at the last two lines." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
ANSWER: You have 60 days to return a tent [1].
source [1] refund-policy.md
source [2] shipping.md
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why must the source list come from the found chunks?" Then STOP. A good answer: So each number points to the text the model was actually given. If it is wrong, give this hint: "Think about what [1] refers to." and ask: "Who decided which chunk is number one?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Grounded Answers". Its goal is: "Make the app say "I don't know" when the documents do not hold the answer, instead of guessing." Promise nothing beyond that.
