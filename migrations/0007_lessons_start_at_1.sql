-- Lessons are numbered from 1, not 0.
--
-- Before this migration the introduction of every course was lesson 0. From now on it is lesson 1, and every
-- lesson after it moves up by one (the folder lesson-00-introduction became lesson-01-introduction in courses/).
-- Progress is saved BY LESSON NUMBER, so the numbers in the database must move with the folders. This
-- migration shifts, by +1: lessons.number, progress.lesson and lesson_state.lesson. Nobody loses progress.
--
-- RUN THIS BEFORE `npm run courses:push` (the push uploads the new numbers). Order for an existing install:
--   1. npm run db:migrate        (this file)
--   2. npm run courses:push      (uploads the renumbered course files)
--   3. npm run deploy            (the website and the AI server now count from 1)
--
-- Only courses that still have a lesson 0 are touched, so a course that already starts at 1 stays as it is
-- and running this file twice moves nothing the second time.
--
-- How it keeps the foreign keys (progress and lesson_state point at lessons) valid after EVERY statement,
-- without PRAGMA tricks: it moves one lesson number at a time, from the highest down. For each number k it
-- copies the lessons row to k+1 (the place is free, because k+1 was already moved), points the progress
-- rows at k+1, and deletes the old row. The copy keeps created_at and content_updated_at, so no lesson is
-- shown as "new" or "updated" because of this move. The insert trigger would tag each course "new", so the
-- course tags are saved first and put back at the end.

CREATE TABLE _renumber (
  course_id   TEXT PRIMARY KEY,
  updated_at  TEXT,
  last_change TEXT
);
INSERT INTO _renumber (course_id, updated_at, last_change)
  SELECT c.id, c.updated_at, c.last_change FROM courses c
   WHERE EXISTS (SELECT 1 FROM lessons l WHERE l.course_id = c.id AND l.number = 0);

-- lesson 60 -> 61
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 60 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 61 WHERE lesson = 60 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 61 WHERE lesson = 60 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 60 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 59 -> 60
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 59 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 60 WHERE lesson = 59 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 60 WHERE lesson = 59 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 59 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 58 -> 59
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 58 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 59 WHERE lesson = 58 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 59 WHERE lesson = 58 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 58 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 57 -> 58
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 57 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 58 WHERE lesson = 57 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 58 WHERE lesson = 57 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 57 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 56 -> 57
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 56 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 57 WHERE lesson = 56 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 57 WHERE lesson = 56 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 56 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 55 -> 56
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 55 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 56 WHERE lesson = 55 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 56 WHERE lesson = 55 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 55 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 54 -> 55
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 54 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 55 WHERE lesson = 54 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 55 WHERE lesson = 54 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 54 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 53 -> 54
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 53 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 54 WHERE lesson = 53 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 54 WHERE lesson = 53 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 53 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 52 -> 53
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 52 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 53 WHERE lesson = 52 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 53 WHERE lesson = 52 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 52 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 51 -> 52
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 51 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 52 WHERE lesson = 51 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 52 WHERE lesson = 51 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 51 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 50 -> 51
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 50 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 51 WHERE lesson = 50 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 51 WHERE lesson = 50 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 50 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 49 -> 50
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 49 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 50 WHERE lesson = 49 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 50 WHERE lesson = 49 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 49 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 48 -> 49
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 48 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 49 WHERE lesson = 48 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 49 WHERE lesson = 48 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 48 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 47 -> 48
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 47 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 48 WHERE lesson = 47 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 48 WHERE lesson = 47 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 47 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 46 -> 47
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 46 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 47 WHERE lesson = 46 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 47 WHERE lesson = 46 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 46 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 45 -> 46
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 45 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 46 WHERE lesson = 45 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 46 WHERE lesson = 45 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 45 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 44 -> 45
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 44 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 45 WHERE lesson = 44 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 45 WHERE lesson = 44 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 44 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 43 -> 44
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 43 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 44 WHERE lesson = 43 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 44 WHERE lesson = 43 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 43 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 42 -> 43
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 42 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 43 WHERE lesson = 42 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 43 WHERE lesson = 42 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 42 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 41 -> 42
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 41 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 42 WHERE lesson = 41 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 42 WHERE lesson = 41 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 41 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 40 -> 41
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 40 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 41 WHERE lesson = 40 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 41 WHERE lesson = 40 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 40 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 39 -> 40
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 39 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 40 WHERE lesson = 39 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 40 WHERE lesson = 39 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 39 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 38 -> 39
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 38 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 39 WHERE lesson = 38 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 39 WHERE lesson = 38 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 38 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 37 -> 38
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 37 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 38 WHERE lesson = 37 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 38 WHERE lesson = 37 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 37 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 36 -> 37
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 36 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 37 WHERE lesson = 36 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 37 WHERE lesson = 36 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 36 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 35 -> 36
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 35 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 36 WHERE lesson = 35 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 36 WHERE lesson = 35 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 35 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 34 -> 35
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 34 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 35 WHERE lesson = 34 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 35 WHERE lesson = 34 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 34 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 33 -> 34
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 33 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 34 WHERE lesson = 33 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 34 WHERE lesson = 33 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 33 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 32 -> 33
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 32 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 33 WHERE lesson = 32 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 33 WHERE lesson = 32 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 32 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 31 -> 32
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 31 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 32 WHERE lesson = 31 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 32 WHERE lesson = 31 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 31 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 30 -> 31
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 30 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 31 WHERE lesson = 30 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 31 WHERE lesson = 30 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 30 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 29 -> 30
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 29 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 30 WHERE lesson = 29 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 30 WHERE lesson = 29 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 29 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 28 -> 29
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 28 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 29 WHERE lesson = 28 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 29 WHERE lesson = 28 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 28 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 27 -> 28
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 27 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 28 WHERE lesson = 27 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 28 WHERE lesson = 27 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 27 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 26 -> 27
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 26 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 27 WHERE lesson = 26 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 27 WHERE lesson = 26 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 26 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 25 -> 26
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 25 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 26 WHERE lesson = 25 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 26 WHERE lesson = 25 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 25 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 24 -> 25
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 24 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 25 WHERE lesson = 24 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 25 WHERE lesson = 24 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 24 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 23 -> 24
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 23 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 24 WHERE lesson = 23 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 24 WHERE lesson = 23 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 23 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 22 -> 23
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 22 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 23 WHERE lesson = 22 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 23 WHERE lesson = 22 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 22 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 21 -> 22
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 21 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 22 WHERE lesson = 21 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 22 WHERE lesson = 21 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 21 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 20 -> 21
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 20 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 21 WHERE lesson = 20 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 21 WHERE lesson = 20 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 20 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 19 -> 20
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 19 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 20 WHERE lesson = 19 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 20 WHERE lesson = 19 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 19 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 18 -> 19
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 18 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 19 WHERE lesson = 18 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 19 WHERE lesson = 18 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 18 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 17 -> 18
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 17 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 18 WHERE lesson = 17 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 18 WHERE lesson = 17 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 17 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 16 -> 17
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 16 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 17 WHERE lesson = 16 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 17 WHERE lesson = 16 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 16 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 15 -> 16
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 15 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 16 WHERE lesson = 15 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 16 WHERE lesson = 15 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 15 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 14 -> 15
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 14 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 15 WHERE lesson = 14 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 15 WHERE lesson = 14 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 14 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 13 -> 14
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 13 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 14 WHERE lesson = 13 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 14 WHERE lesson = 13 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 13 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 12 -> 13
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 12 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 13 WHERE lesson = 12 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 13 WHERE lesson = 12 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 12 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 11 -> 12
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 11 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 12 WHERE lesson = 11 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 12 WHERE lesson = 11 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 11 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 10 -> 11
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 10 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 11 WHERE lesson = 10 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 11 WHERE lesson = 10 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 10 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 9 -> 10
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 9 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 10 WHERE lesson = 9 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 10 WHERE lesson = 9 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 9 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 8 -> 9
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 8 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 9 WHERE lesson = 8 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 9 WHERE lesson = 8 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 8 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 7 -> 8
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 7 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 8 WHERE lesson = 7 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 8 WHERE lesson = 7 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 7 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 6 -> 7
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 6 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 7 WHERE lesson = 6 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 7 WHERE lesson = 6 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 6 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 5 -> 6
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 5 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 6 WHERE lesson = 5 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 6 WHERE lesson = 5 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 5 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 4 -> 5
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 4 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 5 WHERE lesson = 4 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 5 WHERE lesson = 4 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 4 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 3 -> 4
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 3 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 4 WHERE lesson = 3 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 4 WHERE lesson = 3 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 3 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 2 -> 3
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 2 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 3 WHERE lesson = 2 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 3 WHERE lesson = 2 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 2 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 1 -> 2
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 1 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 2 WHERE lesson = 1 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 2 WHERE lesson = 1 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 1 AND course_id IN (SELECT course_id FROM _renumber);

-- lesson 0 -> 1
INSERT INTO lessons (course_id, number, title, header, steps, exercise, files, created_at, content_updated_at)
  SELECT course_id, number + 1, title, header, steps, exercise, files, created_at, content_updated_at
    FROM lessons WHERE number = 0 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE progress     SET lesson = 1 WHERE lesson = 0 AND course_id IN (SELECT course_id FROM _renumber);
UPDATE lesson_state SET lesson = 1 WHERE lesson = 0 AND course_id IN (SELECT course_id FROM _renumber);
DELETE FROM lessons WHERE number = 0 AND course_id IN (SELECT course_id FROM _renumber);

-- Put the course tags back exactly as they were.
UPDATE courses
   SET updated_at  = (SELECT r.updated_at  FROM _renumber r WHERE r.course_id = courses.id),
       last_change = (SELECT r.last_change FROM _renumber r WHERE r.course_id = courses.id)
 WHERE id IN (SELECT course_id FROM _renumber);

DROP TABLE _renumber;
