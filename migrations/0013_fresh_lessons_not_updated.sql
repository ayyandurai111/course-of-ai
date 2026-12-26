-- A big lesson is published in pieces (the text first, then one statement per code file), so right after the
-- lesson is created its content changes a few times. Those first changes are part of creating it, not an edit:
-- they must not tag the lesson (and its course) "Updated". Changes in the first 2 minutes of a lesson's life are ignored.
DROP TRIGGER lessons_track_change;
CREATE TRIGGER lessons_track_change AFTER UPDATE ON lessons
WHEN NEW.content_updated_at IS OLD.content_updated_at
 AND OLD.created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 minutes')
 AND (NEW.title IS NOT OLD.title OR NEW.header IS NOT OLD.header OR NEW.steps IS NOT OLD.steps
      OR NEW.files IS NOT OLD.files
      OR (OLD.visual IS NOT NULL AND NEW.visual IS NOT OLD.visual))
BEGIN
  UPDATE lessons SET content_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
   WHERE course_id = NEW.course_id AND number = NEW.number;
END;
