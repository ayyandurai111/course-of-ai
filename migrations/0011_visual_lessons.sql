-- Visual lessons: an animated companion to a lesson, shown on the website.
--
-- The same course is taught two ways: by an AI through the MCP server, and on the website. A visual lesson belongs to
-- the lesson, so it lives next to the lesson text (courses/<id>/lesson-NN-name/visual.json) and is uploaded by the same
-- `npm run courses:push`. It is served only after the same access check the MCP uses (enrollment or free trial).
--
-- 1. lessons.visual: the visual lesson as JSON text, or NULL when a lesson has none. Existing rows stay NULL.
ALTER TABLE lessons ADD COLUMN visual TEXT;
-- has_visual is computed by the database (nothing writes it): lists ask "does this lesson have a visual?" without
-- reading the visual text of every lesson.
ALTER TABLE lessons ADD COLUMN has_visual INTEGER GENERATED ALWAYS AS (visual IS NOT NULL) VIRTUAL;

-- 2. The "Updated" tag (this is the trigger of migration 0008, plus the visual rule). Adding a visual to a lesson for the first time is NOT an update of the lesson, so every learner
--    would otherwise see "Updated" on every lesson the day this ships. Changing a visual that already exists IS a change.
DROP TRIGGER lessons_track_change;
CREATE TRIGGER lessons_track_change AFTER UPDATE ON lessons
WHEN NEW.content_updated_at IS OLD.content_updated_at
 AND (NEW.title IS NOT OLD.title OR NEW.header IS NOT OLD.header OR NEW.steps IS NOT OLD.steps
      OR NEW.files IS NOT OLD.files
      OR (OLD.visual IS NOT NULL AND NEW.visual IS NOT OLD.visual))
BEGIN
  UPDATE lessons SET content_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
   WHERE course_id = NEW.course_id AND number = NEW.number;
END;

-- 3. The learner's result in the visual lesson. This is NOT `progress` (a finished lesson) and NOT `lesson_state` (the
--    MCP locks): watching a visual never finishes a lesson and never opens or closes a gate. It is only shown on the
--    dashboard. `score` is the number of quiz answers right the first time, `total` the number of questions.
CREATE TABLE visual_progress (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id  TEXT NOT NULL,
  lesson     INTEGER NOT NULL,
  score      INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
  total      INTEGER NOT NULL DEFAULT 0 CHECK (total >= 0),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, course_id, lesson),
  FOREIGN KEY (course_id, lesson) REFERENCES lessons (course_id, number) ON DELETE CASCADE,
  CHECK (score <= total)
);
