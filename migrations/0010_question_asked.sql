-- Step 1 of a lesson now comes in two replies: the explanation first, the understanding question second.
-- `asked_at` is when the question was handed out (ask_question). NULL means: only the explanation was given so far.
-- Existing rows keep working: a learner who is still in phase 'explain' simply gets the question with ask_question.
ALTER TABLE lesson_state ADD COLUMN asked_at TEXT;
