# When each lesson gets its code

> Since the fast flow, a lesson takes two calls: `unlock_code` (steps 2.., the code, the test steps) and `ship_and_next` (finish and the next lesson's step 1). It runs the single tools below inside one call, with the same locks. See [MCP_TOOLS.md](MCP_TOOLS.md#the-fast-flow-two-calls-per-lesson). The lesson texts still name the single tools; the teaching rules say to do the same job with the two combined ones.

Every lesson runs in this order, **enforced by the server** (`server/gates.ts`; the rules and their limits are in `docs/MCP_TOOLS.md`):

1. **Step 1: explain.** A short explanation in plain words. Step 1 never has code.
2. **Understanding question, then STOP.** The step ends with ONE question. The AI waits for the learner's own answer, then calls `check_answer`.
3. **Code.** `open_lesson` step 2, then `get_code(N)` (N is the lesson's own number). The AI writes the files itself, once.
4. **Run commands, then STOP.** The AI gives the exact commands. The learner runs them and says what they saw. The AI then calls `check_run`.
5. **Finish.** The later steps (3 and up) open only after `check_run`. After the last step and its tests, `mark_done`.

The server refuses a call that comes too early (step 2 or the code before `check_answer`, step 3 and up or `mark_done` before `check_run`, `mark_done` before the last step). It also refuses a confirm that comes too soon after the step or the code, or with an empty answer. Finished lessons are review mode: no locks. The text in every `lesson.md` says the same (one standard "lock rules" note at the top, and an understanding-question note at the end of step 1); `scripts/standardize-lesson-notes.mjs` wrote it, and `tests/lessons/test_code_flow.py` checks it.

Where the code comes in (`tests/lessons/test_code_flow.py` checks this for every lesson):

- **Step 2 get code**: the lesson has 3 or more steps, and a later step ("Break it", the goal question, a quality gate ...) needs the code. The run report (`check_run`) comes before step 3.
- **Last step get code**: the lesson has only 2 steps, so the code comes in step 2, which is the last step. The run report comes before `mark_done`.

In both cases the code is fetched only after the learner answered the question in step 1.

## ai-harness-engineering

**Step 2 get code (17 lessons)**

- Lesson 1: Introduction
- Lesson 2: What Is a Harness?
- Lesson 3: The Agent Loop
- Lesson 4: Tool Design
- Lesson 5: MCP and Integrations
- Lesson 6: Context Engineering
- Lesson 7: Prompt Engineering for Agents
- Lesson 8: Memory and State
- Lesson 9: Planning, Orchestration, and Multi-Agent Systems
- Lesson 10: Safety, Permissions, and Sandboxing
- Lesson 11: Evaluation, Observability, and Debugging
- Lesson 12: Skills: Teaching Your Agent New Know-How
- Lesson 13: Skills in Practice: Writing, Testing, and Trusting
- Lesson 14: Hooks: Rules That Always Run
- Lesson 15: Self-Checking: Look Before You Hand Over
- Lesson 16: Streaming: Show Progress While It Works
- Lesson 17: Production, Deployment, and the Future

**Last step get code (0 lessons)**

- none

## rag-systems

**Step 2 get code (3 lessons)**

- Lesson 1: Introduction
- Lesson 25: Access Control and Leaky Caches
- Lesson 27: Observability and Capstone

**Last step get code (24 lessons)**

- Lesson 2: What Is RAG, and When Not to Use It
- Lesson 3: Loading Documents
- Lesson 4: Chunking
- Lesson 5: Embeddings
- Lesson 6: Vector Store
- Lesson 7: Retrieve and Answer
- Lesson 8: Grounded Answers
- Lesson 9: Hybrid Search
- Lesson 10: Reranking
- Lesson 11: Contextual Chunks
- Lesson 12: Parent-Child Chunks
- Lesson 13: Follow-up Questions
- Lesson 14: Query Expansion
- Lesson 15: Measure Retrieval
- Lesson 16: Measure Answers
- Lesson 17: Caching Layers
- Lesson 18: Semantic Cache
- Lesson 19: Fresh Caches and Prompt Caching
- Lesson 20: Rate Limits, Cost and Speed
- Lesson 21: Agentic RAG
- Lesson 22: Facts, Tables and Graphs
- Lesson 23: Images in RAG
- Lesson 24: Defending Against Poisoned Documents
- Lesson 26: Ingestion Pipelines
