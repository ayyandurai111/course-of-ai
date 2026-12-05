# Lesson 21: Testing

Goal: test your agent without a real model, and score it on a set of questions.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Tracing". Its goal, in the lesson's own words, is: "record every step of a run with LangSmith, and open your agent in Studio to look inside it." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: How do you know it still works?
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

On Monday you improve the prompt so that tent questions work better. On Friday a customer finds that shipping questions broke. Nobody noticed, because nobody checked. An agent is hard to test: the model's answers change from run to run, a real call costs time and money, and "correct" is often a matter of degree. The LangChain docs describe layers of testing, from fast and exact to slow and realistic.

### Layer 1: unit tests with a fake model
**Unit tests** check small, exact pieces, quickly and for free. You already have many: the file tools, the fence, BM25, rank fusion, the routing decisions. For the agent itself, you replace the real model with a **fake chat model** that returns answers you wrote. LangChain Core has one: `GenericFakeChatModel` (from `langchain_core.language_models.fake_chat_models`). You give it an iterator of messages, and it returns one for each call:

    model = GenericFakeChatModel(messages=iter([AIMessage(content="first"), AIMessage(content="second")]))

Then you build the agent with that model, and add `InMemorySaver` as the checkpointer to test several turns of one conversation. This tests everything around the model: memory, threads, state. A plain fake model does not call tools by itself, so test your tools directly (as in the Tools lesson) and use the later layers to check which tool the real model chooses.

### Layer 2: integration tests
**Integration tests** use the real model and real services, to check that the parts work together, the key is valid and the speed is acceptable. They are slow, they cost something, and they can be flaky, because the model is not deterministic. So keep them **separate** from unit tests. We use a marker called `integration`, and a `pytest.ini` that skips them by default. Skip them when there is no key, use a small cheap model, and assert on the idea ("the answer mentions 60"), not on exact wording.

### Layer 3: evaluations (evals)
An **eval** runs the agent on a **dataset** of questions and scores the results. You do not ask "is it identical?" but "is it good enough, and is it better than last week?". Each case holds a question and what you expect. We score two things:

- **The answer:** does it contain the facts it must (for example "60" for the tent window)?
- **The trajectory:** which tools did the agent call? The trajectory is the sequence of messages, including the tool calls.

There are four standard ways to compare a trajectory with the expected one (they have the same names in the `agentevals` library):

| Mode | The agent passes if it calls |
| --- | --- |
| `strict` | Exactly the expected tools, in the same order |
| `unordered` | Exactly the expected tools, in any order |
| `superset` | At least the expected tools (extra calls are fine) |
| `subset` | Only tools from the expected list (fewer is fine) |

Use `superset` for "it must search", and `strict` with no tools for "it must not search for simple maths".

### Libraries and services
The `agentevals` package (`pip install agentevals`) has these checks ready: `create_trajectory_match_evaluator(trajectory_match_mode=...)` for matching, and `create_trajectory_llm_as_judge(...)`, where another model judges the whole trajectory against a prompt. LangSmith can run evals at scale and track results over time. In this lesson we write the small version ourselves, so you can see what is inside.

### Good habits
Keep the expected answers checkable. Run the evals several times when they matter, because one failure may be luck. Do not tune your prompt on the very questions you report. And every real failure you find becomes a new case in the dataset, so it can never come back unnoticed.

### Before the code
Teacher note: Ask this one question and wait: "Which tests should run on every file save, and why?" Turn it into a multiple-choice question with these four options, in this order: A) Unit tests with a fake model: they are fast, free and repeatable. B) Integration tests, because they are the most realistic ones. C) Evals with a judge model, because they are the most thorough. D) None of them, because agent behavior cannot be tested. (the right option is A; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(21) once). New: src/mylc/evals/scoring.py (the scoring functions), tests/evals/dataset.json (seven questions), scripts/run_evals.py, tests/test_agent_fake.py (an agent with a fake model), tests/test_evals.py (the scoring), tests/integration/test_live_agent.py (two real-model tests) and pytest.ini. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: scoring.py is plain Python (tool_names, match_trajectory and score_case), the dataset is a JSON file, run_evals.py runs the documents agent over it and prints PASS or FAIL for every case, and the fake-model tests show the agent logic without any network. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "Out of the seven questions in the dataset, how many do you expect the agent to pass?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. The index from the RAG Foundations lesson must exist for run_evals.py: run python scripts/ingest.py if it does not. Be honest about the results: an eval can fail because of the model's wording and not a real bug, so read the failing answers before changing any code. If GenericFakeChatModel or the agent refuses a fake model, read the error together and check the testing page of the official docs. At the end, help the learner add two cases about THEIR own agent (from set_dream_agent) to dataset.json. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code has five parts. `src/mylc/evals/scoring.py` has the scoring in plain Python: `tool_names` (which tools were called), `match_trajectory` (the four modes), and `score_case`. `tests/evals/dataset.json` has seven questions with what to expect. `scripts/run_evals.py` runs the documents agent on all of them. `tests/test_agent_fake.py` tests the agent with a fake model. `tests/integration/test_live_agent.py` has two real-model tests that are skipped unless you ask for them.

First the fast tests (the integration tests are skipped by default), then the evals, then the integration tests on purpose:

    pytest
    python scripts/run_evals.py
    pytest -m integration

New this lesson:
- `src/mylc/evals/scoring.py` (score the answer and the trajectory)
- `tests/evals/dataset.json` and `scripts/run_evals.py` (the eval)
- `tests/test_agent_fake.py` and `tests/test_evals.py` (fast tests, no network)
- `tests/integration/test_live_agent.py` and `pytest.ini` (real-model tests, kept apart)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, run `python scripts/run_evals.py` twice. Do the same cases pass both times? This is why one run proves little.

Second, read the FAIL lines. For one failing case, look at the saved answer in `tests/evals/last_run.json`. Is the agent wrong, or is the check too strict? Fix the one that is at fault.

Third, in `RAG_PROMPT` in `agent.py`, delete the line "Do not guess" and run the evals again. Do the "kayaks" case and the others change? The eval is how you find out that a prompt change helped or hurt.

### Before you go on
You can now check your agent on every change, and see a score. The next lesson shows how to look inside a run when something goes wrong.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which two questions would you add to the dataset for your own agent: one it must answer well, and one where it must refuse or say it does not know?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
