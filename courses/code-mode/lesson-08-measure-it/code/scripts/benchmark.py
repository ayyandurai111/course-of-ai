# benchmark.py: run every task in both modes and compare. This makes real model calls, so it takes a few minutes.
# Try: python scripts/benchmark.py            (one run of each)
#      python scripts/benchmark.py 3          (three runs of each: better, because models vary)
import json
import sys
from pathlib import Path

from codemode import config, discovery, report, tasks
from codemode.agent import run
from codemode.meter import Meter

runs = int(sys.argv[1]) if len(sys.argv) > 1 else 1
registry = discovery.full_registry()  # both modes get the same fourteen tools
trace_dir = config.ROOT / "traces"
trace_dir.mkdir(exist_ok=True)

rows = []
for task in tasks.TASKS:
    for mode in ("direct", "code"):
        for i in range(1, runs + 1):
            meter, trace = Meter(), []
            try:
                answer = run(task["question"], mode, registry, meter, verbose=False, trace=trace)
                correct = "yes" if tasks.is_correct(task, answer) else "no"
            except Exception as e:  # an API error should not lose the other results
                answer, correct = f"error: {e}", "error"
            rows.append({
                "task": task["id"], "mode": mode, "correct": correct, "rounds": meter.rounds,
                "tool_calls": meter.tool_calls, "tokens_sent": meter.prompt_tokens,
                "tokens_written": meter.completion_tokens, "seconds": f"{meter.seconds:.1f}",
            })
            print(f"done: {task['id']} / {mode} / run {i}: {correct}")
            if trace:
                Path(trace_dir / f"{task['id']}-{mode}-{i}.json").write_text(json.dumps(trace, indent=2), encoding="utf-8")

print("\n" + report.table(rows))
print("\n" + report.summary(rows))
report.save_csv(rows, config.ROOT / "results.csv")
print("\nSaved results.csv. The code the model wrote in Code Mode is in the traces folder.")
