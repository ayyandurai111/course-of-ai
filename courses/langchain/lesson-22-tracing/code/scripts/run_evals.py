"""run_evals.py: run the documents agent on a dataset of questions and score it.
Run: python scripts/run_evals.py        Flags: --min 0.7 (exit with an error below this pass rate)"""
import argparse
import json

from mylc import config
from mylc.agent import build_rag_agent
from mylc.evals.scoring import load_cases, score_case
from mylc.rag.vectorstore import load_chunks, load_store

parser = argparse.ArgumentParser()
parser.add_argument("--min", type=float, default=0.0)
parser.add_argument("--dataset", default=str(config.ROOT / "tests" / "evals" / "dataset.json"))
args = parser.parse_args()

cases = load_cases(args.dataset)
agent = build_rag_agent(load_store(), load_chunks())
results = []
for case in cases:
    result = agent.invoke(
        {"messages": [{"role": "user", "content": case["question"]}]},
        config={"recursion_limit": config.RECURSION_LIMIT},
    )
    score = score_case(case, getattr(result, "value", result)["messages"])
    results.append(score)
    mark = "PASS" if score["passed"] else "FAIL"
    print(f"{mark}  tools={score['tools']}  trajectory={'ok' if score['trajectory_ok'] else 'WRONG'}  "
          f"answer={'ok' if score['answer_ok'] else 'WRONG'}  | {score['question']}")

passed = sum(1 for r in results if r["passed"])
rate = passed / len(results) if results else 0.0
print(f"\nPassed {passed} of {len(results)} ({rate:.0%})")
out = config.ROOT / "tests" / "evals" / "last_run.json"
out.write_text(json.dumps(results, indent=2), encoding="utf-8")
print(f"Details saved to {out.relative_to(config.ROOT)}")
raise SystemExit(1 if rate < args.min else 0)
