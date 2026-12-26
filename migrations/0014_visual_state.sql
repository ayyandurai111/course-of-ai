-- Where each learner stopped in the VISUAL lessons of a course, so opening the course again continues there.
--
-- This is separate from `lesson_state` (where the AI teacher / MCP stopped) on purpose: watching a visual never moves
-- the MCP lesson, and learning with the AI never moves the visual. Neither one opens or closes a lesson.
--   step      the step on screen last (where to continue)
--   max_step  the furthest step seen (the quiz opens at the last one)
--   updated_at  the newest row of a course is the lesson to continue with
CREATE TABLE visual_state (
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id   TEXT NOT NULL,
  lesson      INTEGER NOT NULL,
  step        INTEGER NOT NULL DEFAULT 1 CHECK (step >= 1),
  max_step    INTEGER NOT NULL DEFAULT 1 CHECK (max_step >= 1),
  total_steps INTEGER NOT NULL DEFAULT 1 CHECK (total_steps >= 1),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, course_id, lesson),
  FOREIGN KEY (course_id, lesson) REFERENCES lessons (course_id, number) ON DELETE CASCADE,
  CHECK (step <= total_steps AND max_step <= total_steps)
);
