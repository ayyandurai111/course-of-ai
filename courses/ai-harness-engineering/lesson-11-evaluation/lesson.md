# Lesson 11: Evaluation, Observability, and Debugging

Goal: Measure whether your agent works, see what it did, and find out why it fails.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A developer adds one line to her agent's system prompt: "Keep answers short." A few days later users say the agent gives worse answers. Nobody can say when it started, or why. She has no tests to rerun and no record to read.

Teacher note (question): What would you set up so you catch this in minutes?
Teacher note (hint): How do you usually find out that a code change broke something?
Teacher note (answer): A small set of test tasks, run after every change, plus a record of each step.

## Concept

A **task** is one test: an input and a rule for success. A **trial** is one run of a task. A **grader** is the logic that decides pass or fail. A code-based grader checks something exact, such as "did the agent call a certain tool". It is fast and cheap. Run your tasks after every change.

Here the "short answers" line had made the agent skip reading files, so it answered from guesses.

A trial is one run of a task, and because results vary, you run each task several times. The transcript is everything the agent said and did, and the outcome is the final state of the world.

### Go deeper (only if the learner asks)
A normal function test gives an input and checks one output. An agent is different in three ways. It takes many steps, so there are many places to go wrong. Its results change from run to run, so one success proves little. And "correct" often has several parts: the final answer, the actions taken, and what was left behind.

The difference between transcript and outcome matters. An agent can say "I fixed the bug" in its transcript while the tests still fail in the outcome. Grade the outcome when you can, then read transcripts to see how the agent got there.

There are three kinds of graders. A **code-based grader** checks something exact: does the answer contain "Friday", did the agent call a certain tool, did it finish in under five steps. It is fast, cheap and always gives the same verdict, but it is brittle for open-ended answers. A **model-based grader** asks a model to judge the answer against a rubric. It handles open-ended work but must be checked against human judgment. A **human grader** is the most trusted and the slowest, mainly used to check model graders. Start with code-based graders.

You cannot debug what you cannot see. The tool is a **trace**: a record of every step, with the model calls, the tool calls, their inputs and the size of the results. A good trace answers fast: which tools in what order, how many tokens per step, which result was huge, did the agent repeat itself, where did the time go?

Teacher note (question): An agent says "I fixed the bug" but the tests still fail. What should the grader trust? A) The outcome: the real final state B) The agent's own summary C) The length of the answer D) How confident it sounds
Teacher note (hint): One is a claim, one is a fact. Then ask instead: "What would you check yourself before believing 'I fixed it'?"
Teacher note (answer): A. Grade the outcome when you can.

## Code

A tiny test run: the fake agent only reads files when its prompt does not ask for short answers.

```python
def agent(prompt):
    if "short" in prompt:
        return {"answer": "12", "tools": []}          # guesses
    return {"answer": "2", "tools": ["list_files"]}

def grade(result):
    return "list_files" in result["tools"] and result["answer"] == "2"

for prompt in ["Help the user.", "Help the user. Keep answers short."]:
    print(prompt, "->", "PASS" if grade(agent(prompt)) else "FAIL")
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
Help the user. -> PASS
Help the user. Keep answers short. -> FAIL
```

Teacher note (question): Which prompt passes?
Teacher note (hint): The grader wants a tool call and the right answer.
Teacher note (answer): The first passes; the second fails.

## Break

Second problem: agents do not behave the same every time. This one fails one run in ten, but the test runs it only once and says all is well.

```python
def run_agent(trial):
    return trial % 10 != 9        # fails one run in ten

def evaluate():
    passed = run_agent(0)
    return "PASS" if passed else "FAIL"

print(evaluate())
```

Output of the broken code:

```text
PASS
```

Teacher note (question): Change 1 line so the task passes only if all 10 trials pass.
Teacher note (hint): Python has a function that is True only when every item is True.
Teacher note (answer): passed = all(run_agent(t) for t in range(10))

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-    passed = run_agent(0)
+    passed = all(run_agent(t) for t in range(10))
```

Teacher note (output after the fix):
```text
FAIL
```

## Wrap

You can now measure your agent and find out why it fails. Next, "Skills": know-how in small folders that the agent loads only when a task matches.

### Go deeper (only if the learner asks)
Because agents are not the same every time, one run tells you little. Two numbers help. **pass@k** is the chance that at least one of k runs succeeds. It measures what the agent can do, and matters when a retry is cheap. **pass^k** is the chance that all k runs succeed. It measures reliability, and matters when users expect it to work every time.

Take an agent that succeeds 90% of the time on each run. Over ten runs it almost surely succeeds at least once, but the chance that it succeeds every time is only about 35%, if the runs are independent. A "90% agent" sounds good until a user depends on it ten times.

Anthropic separates two kinds of suites. **Capability evals** are hard tasks with a low pass rate; they show where the agent is weak and give you something to climb. **Regression evals** are tasks the agent already passes and should stay near 100%; they tell you when a change broke something that worked. A task you fixed once should move into the regression suite so it cannot silently break again.

Two cautions. Write tasks that are unambiguous, so two experts would give the same verdict. And do not tune your prompts until your ten tasks pass and then stop, because that fits the agent to the tests. Keep a few tasks aside that you never tune against. No single method catches everything. Anthropic compares it to slices of Swiss cheese: each layer has holes, but the holes rarely line up.

When a run goes wrong, work in a fixed order. First **reproduce** it: run it again and see whether it fails again, and how often. Second, **read the trace** from the start and find the first step that looks wrong. Third, **name the failure**, because most failures fall into a few groups, and each points at one part of the harness:

- Picks the wrong tool, or sends strange input: unclear tool name or description ("Tool Design").
- Repeats the same call again and again: no stop rule, or a result the model cannot understand (the lessons The Agent Loop and Tool Design).
- Good at first, worse later in a long run: context full of old results ("Context Engineering").
- Forgets a decision from an earlier run: nothing saved, or notes cut off ("Memory and State").
- Splits a job badly, or helpers return little: vague tasks for helpers ("Multi-Agent").
- Does something it should not, or cannot do what it should: fence or gate too loose or too tight ("Safety and Sandboxing").

Only after you rule these out should you blame the model. And when you find the cause, turn the failure into a new test task so it stays fixed.

Teacher note (question): In one line: why is one successful run not enough?
Teacher note (hint): Would the same run succeed again?
Teacher note (answer): Results vary from run to run, so one success says little about reliability.
