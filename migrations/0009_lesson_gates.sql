-- Server-side lesson locks (see server/gates.ts and docs/LESSON_CODE_FLOW.md).
--
-- Every lesson now runs in an order the SERVER enforces, whatever AI app or model teaches it:
--   explain -> (learner answers the understanding question) -> understood
--           -> (code is fetched and written)                 -> coded
--           -> (learner runs it and reports what they saw)   -> verified
--           -> save_progress
-- The phase lives next to the step the learner is on, so it survives a new session.
--
-- Existing rows keep working: they start in phase 'explain' at max_step 1, and the server clamps the
-- "resume" step to what the phase allows, so nobody is stuck. Finished lessons are never gated.

ALTER TABLE lesson_state ADD COLUMN phase TEXT NOT NULL DEFAULT 'explain'
  CHECK (phase IN ('explain', 'understood', 'coded', 'verified'));
-- When the current phase began (ISO time). In 'explain' it is when step 1 was first served; in 'coded' it is when the code was handed out.
ALTER TABLE lesson_state ADD COLUMN phase_at TEXT;
-- The furthest step of this lesson that was served.
ALTER TABLE lesson_state ADD COLUMN max_step INTEGER NOT NULL DEFAULT 1;
-- The learner's own words (cleaned, shortened): the answer to the understanding question, and what they saw when they ran the code.
ALTER TABLE lesson_state ADD COLUMN check_answer TEXT;
ALTER TABLE lesson_state ADD COLUMN run_report TEXT;
