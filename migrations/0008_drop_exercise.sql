-- Exercises are removed from every course. Lessons are now lesson.md + code/ only.
--
-- The trigger that tags a lesson "Updated" mentions the exercise column, and SQLite will not drop a column
-- a trigger uses. So: drop the trigger, drop the column, create the trigger again without the exercise.
-- Run this BEFORE `npm run courses:push` (the push no longer sends an exercise).

DROP TRIGGER IF EXISTS lessons_track_change;

ALTER TABLE lessons DROP COLUMN exercise;

CREATE TRIGGER lessons_track_change AFTER UPDATE ON lessons
WHEN NEW.content_updated_at IS OLD.content_updated_at
 AND (NEW.title IS NOT OLD.title OR NEW.header IS NOT OLD.header OR NEW.steps IS NOT OLD.steps
      OR NEW.files IS NOT OLD.files)
BEGIN
  UPDATE lessons SET content_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
   WHERE course_id = NEW.course_id AND number = NEW.number;
END;
