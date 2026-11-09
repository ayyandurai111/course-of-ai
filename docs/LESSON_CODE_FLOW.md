# When each lesson gets its code

Every lesson runs in the order: **teach, then code, then `save_progress`**. Step 1 never has code. `tests/lessons/test_code_flow.py` checks this for every lesson.

- **Step 2 get code**: the lesson has 3 or more steps, and a later step ("Break it", the goal question, a quality gate ...) needs the code.
- **Last step get code**: the lesson has only 2 steps, so the code comes in step 2, which is the last step.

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

