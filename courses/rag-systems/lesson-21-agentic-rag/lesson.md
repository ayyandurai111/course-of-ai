# Lesson 21: Agentic RAG

Goal: Let the app decide how to search, and say "I don't know" when it still finds nothing.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A customer asks a question that needs two facts.

> **Question:** Compare the tent return rule with the shoe return rule.
> **Answer:** Tents can be returned within 60 days.

The shoes are missing.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the shoes be missing?" A) One search was used for a question with two parts  B) The shop has no shoe rule  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

An **agent** decides how to search. **Route**: none, single or multi. **Plan**: split a multi question into simple ones. **Grade**: do the chunks really answer it? If not, rephrase and search again. Every decision is a model call, so use it only where plain RAG fails.

For example, "Compare tent and shoe rules" is a multi question: search once for tents and once for shoes.

Route and plan are prompts like the ones you have written. Grading needs a loop, so here it is for one small question.

    MAX_STEPS = 3

    def look_up(part):
        query = part
        for step in range(MAX_STEPS):
            found = search_text(query)
            verdict = ask(f"Question: {part}\nChunks: {found}\n"
                          "Do the chunks answer it? Reply yes or no.")
            if verdict.strip().lower().startswith("yes"):
                return found
            query = ask(f"Reword this search. Reply with it only: {query}")
        return []

`search_text(query)` stands for your search from lesson 6, returning a list of chunk texts. Anything other than "yes" counts as no. An empty result means give up: say "I don't know". One small question can cost up to 6 model calls. For the route, ask the model to reply with one word (none, single or multi). For the plan, ask for one small question per line and call `look_up` on each.

Teacher note: Teach the text above first. Then ask: "What should an agent do with 'hello'?" A) Search three times  B) Route it as none and just chat  C) Split it into two questions. Then STOP. The answer is B. If wrong, give this hint: "Not every message needs documents." If wrong again, give the answer kindly and go on.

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

docs = {"tent": "Tents: return within 60 days.",
        "shoe": "Shoes: return within 30 days."}

def agent(question):
    plan = ask(f"Which of these topics does the question need: tent, shoe, none?\n"
               f"Question: {question}\nReply with the topic words only.").lower()
    found = [text for topic, text in docs.items() if topic in plan]
    print("searches:", len(found))
    if not found:
        return "I don't know"
    return ask(f"Using only this: {found}\n{question}")

print(agent("Compare the tent return rule with the shoe return rule."))
print(agent("Do you sell kayaks?"))
```

How to read it:

- The first call plans what to look up.
- The code runs one lookup per planned topic.
- If nothing is found it says "I don't know" without a second call.

Teacher note: Show the program and "How to read it". Ask: "For the kayak question, what should the program print if the plan is "none"?" Then STOP. The answer: searches: 0, then I don't know. If wrong, give this hint: "What is in `found` when no topic matches?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
searches: 2
Tents have 60 days; shoes have 30 days.
searches: 0
I don't know
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why plan the search before searching?" Then STOP. A good answer: A question with two parts needs a lookup for each part. If it is wrong, give this hint: "How many facts does a compare question need?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Facts, Tables and Graphs". Its goal is: "Search table rows, and answer questions that need two facts joined together." Promise nothing beyond that.
