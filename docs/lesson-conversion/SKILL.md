---
name: course-lesson-conversion
description: Use to convert Course of AI lessons (courses/*/lesson-*/lesson.md) to the question-led, real-code format with NVIDIA's free API, and to verify them.
---

# Convert Course of AI lessons

Work in the repo root (`ayyandurai111/course-of-ai`) after the patch `course-of-ai-all-changes.patch` is applied. The owner writes in Tamil and English.

## 1. Status (31 Dec 2026)

| Course | Lessons | State |
|---|---|---|
| ai-harness-engineering | 17 | converted |
| langchain | 23 | converted |
| code-mode | 8 | converted |
| agent-skills | 8 | converted |
| rag-systems | 27 | converted (not yet run on real models) |
| Office Work ("professional"): ai-agents-automation-for-office-work 18, finance 15, HR 16, marketing 17, prompt-context-engineering 20 | 86 | not started, owner reviews AI Engineer first |
| ML & DL: dl-foundations 16, ml-algorithms-data 12, ml-foundations 14, ml-unsupervised-rl 13, transformers-llm-genai 16 | 71 | not started, same |

Check with: `grep -l integrate.api.nvidia courses/<course>/*/lesson.md | wc -l`

## 2. What the owner wants
- Each lesson answers "What is it?" and "How do I build it in real code?". No pretend-model logic lessons.
- Real code on NVIDIA's free API.
- Never ask about something not yet taught. A learner who is asked a question they cannot answer gets frustrated.
- Keep each course's topics, facts, story and "More / Go deeper" text.
- Office Work courses are no-code for office workers: keep them no-code. ML & DL keep their math and Colab. Ask the owner before changing that.

## 3. The four parts (Problem, Concept, Code, Wrap; there is no Break stage)
1. **Problem**: short story, no solution. Optional guess from everyday sense with A), B), C) Not sure. No hint or retry.
2. **Concept**: teach first (what it is, one small example, 4-space indented diagram if useful), then one A-C question answerable from that text.
3. **Code**: real program, then "How to read it:" with 3-4 bullets, then a predict question about behaviour (not exact model words), then example output labelled as one run.
4. **Wrap**: one "why, in your own words" question.

Question rules for the AI teacher are already in `server/fiveStage.ts` (see `docs/QUESTION_DESIGN.md`). Do not rewrite them.

## 4. Code rules
- Write `base_url="https://integrate.api.nvidia.com/v1"` literally; `api_key=os.environ["NVIDIA_API_KEY"]`.
- Default chat model: `os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")`, with `extra_body={"chat_template_kwargs": {"enable_thinking": False}}`.
- **RAG exception**: the course names chat `mistralai/mistral-large-4-1t-a52b` and embedding `nvidia/nemotron-3.5-embed-1b`. Keep them, overridable by env var. Check each model's build.nvidia.com page for required parameters (`input_type` for embeddings is unconfirmed; do not send the nemotron-only `extra_body` to Mistral).
- Use the `openai` client for plain calls. Check real library signatures, not memory.
- Short (aim under 45 lines), standalone. Never invent an endpoint.
- Setup (free key at build.nvidia.com, `pip install`, set `NVIDIA_API_KEY` on Windows PowerShell `$env:NVIDIA_API_KEY="..."` or Mac/Linux `export`, never paste it in chat) goes in lesson 1; later lessons point to it. Remove "no API key needed" text, including in course.json.
- Each stage under 7000 characters.

## 5. Procedure, one lesson at a time (save as you go)
1. Read the whole lesson.md and its visual.json. A finished example: `courses/langchain/lesson-05-*/lesson.md`.
2. Rewrite the four parts.
3. Write `tests/lessons/replies/<course>/<lesson-folder>.json` = `{"code": [...], "break": [...]}` (reply format is documented at the top of `tests/lessons/stand_in.py`; `[]` if no model call).
4. Run every sample with `stand_in.run(code, replies)`. Paste exactly what it printed as the expected output. No random or date-dependent output.
5. visual.json: replace fake-model wording or old snippets. Its quoted sentences and numbers must still appear in lesson.md (lines starting "Teacher note" do not count).

## 7. Verify
```
pip install openai langchain langchain-openai langgraph mcp deepagents fastmcp numpy langchain-text-splitters
python -m unittest discover -s tests/lessons      # skipped tests prove nothing: install what is missing
npm install
npm run courses:check
npm test
```
`tests/backend/lesson-tools.test.mjs` (not part of `npm test`) already failed 2 checks before this work.

## 8. Still unverified
- Nothing has run against real NVIDIA models. All example outputs come from the stand-in. Run lessons with a real key first, above all LangChain 18 and the lessons that need the model to call a tool (LangChain 13, 15, 16, 17, 21, 22).
- `courses/langchain/lesson-02/visual.json` still shows ChatNVIDIA; `lesson-21/visual.json` still teaches a fake chat model.
- Some Code Mode samples are up to 55 lines.

## 9. Publish (owner only)
`npm run deploy` (site and teaching rules), then `npm run courses:push` (lessons).
