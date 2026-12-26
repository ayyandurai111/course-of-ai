-- Course categories (for example "Developer"). One row per category, one category per course.
--
-- Adding another category later needs NO new migration: add it to courses/categories.json, set
-- "category": "<id>" in the course's course.json, then run `npm run courses:push`. Both are plain data rows.
-- A new migration is only needed when the SHAPE changes (a new column, for example a category icon).
CREATE TABLE categories (
  id         TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 64 AND id NOT GLOB '*[^a-z0-9-]*' AND id NOT GLOB '-*'),
  name       TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  sort       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO categories (id, name, sort) VALUES ('developer', 'Developer', 1);

-- Every course that exists today is a developer course, so the default fills them all in.
-- (No REFERENCES clause: SQLite refuses to add a NOT NULL foreign-key column with a default. courses:push checks the
-- category exists in categories.json instead.)
ALTER TABLE courses ADD COLUMN category TEXT NOT NULL DEFAULT 'developer'
  CHECK (length(category) BETWEEN 1 AND 64 AND category NOT GLOB '*[^a-z0-9-]*' AND category NOT GLOB '-*');

CREATE INDEX courses_category_idx ON courses (category, sort);
