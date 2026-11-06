# eval_answers.py: grade the answers. A second model call acts as the judge. The cache is switched off here.
# Usage: python eval_answers.py
import json

from rag import llm
from rag import pipeline
from rag import config

JUDGE = """You are grading an answer from a document question-answering system.
Question: {question}
Correct answer: {reference}
Context the system was given:
{context}
System answer: {answer}

Reply with JSON only: {{"faithful": true or false, "correct": true or false, "reason": "one short sentence"}}
- faithful: every claim in the system answer is supported by the context. Saying "I don't know" is faithful.
- correct: the system answer agrees with the correct answer."""

items = json.load(open(config.EVALS_DIR / "eval_set.json", encoding="utf-8"))
faithful = correct = 0
for x in items:
    result = pipeline.answer(x["question"], use_cache=False)  # never grade the cache, grade the pipeline
    context = "\n".join(c["text"] for c in result["chunks"]) or "(nothing retrieved)"
    verdict = llm.extract_json(
        llm.chat([{"role": "user", "content": JUDGE.format(context=context, answer=result["answer"], **x)}], max_tokens=150),
        default={"faithful": False, "correct": False, "reason": "judge gave no JSON"},
    )
    faithful += bool(verdict.get("faithful"))
    correct += bool(verdict.get("correct"))
    print(f"faithful={verdict.get('faithful')!s:<5} correct={verdict.get('correct')!s:<5} {x['question']}\n    {verdict.get('reason')}")

n = len(items)
print(f"\nfaithfulness: {faithful}/{n} = {faithful / n:.0%}")
print(f"correctness:  {correct}/{n} = {correct / n:.0%}")
