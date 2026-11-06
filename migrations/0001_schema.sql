-- Cloudflare D1 (SQLite) schema. This is the whole database in one file.
-- Apply it with:  npm run db:migrate        (production)   or   npm run db:migrate:local   (your computer)
--
-- Sign-in is our own Google OAuth (see 0004_better_auth.sql). The `users` table
-- below is our own copy (id, email, dates), filled in by the API each time a learner signs in.
-- Only the Pages Functions read or write these tables. The browser never talks to D1.
--
-- Times are ISO 8601 UTC text (2026-01-31T09:30:00.000Z), the same format JavaScript's toISOString gives,
-- so they sort correctly as plain text. JSON columns hold JSON text. Booleans are 0 and 1.

CREATE TABLE users (
  id               TEXT PRIMARY KEY,                       -- a UUID
  email            TEXT NOT NULL,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_sign_in_at  TEXT
);

CREATE TABLE courses (
  id          TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 64 AND id NOT GLOB '*[^a-z0-9-]*' AND id NOT GLOB '-*'),
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  highlights  TEXT NOT NULL DEFAULT '[]',                  -- JSON: lesson titles for the public course page
  topics      TEXT NOT NULL DEFAULT '[]',                  -- JSON: a few short chips for the course card
  published   INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  sort        INTEGER NOT NULL DEFAULT 0,
  price_cents INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  currency    TEXT NOT NULL DEFAULT 'usd' CHECK (length(currency) = 3 AND currency NOT GLOB '*[^a-z]*'),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- "New" / "Updated" tag on the landing page: when a lesson was last added or really changed.
  updated_at  TEXT,
  last_change TEXT CHECK (last_change IN ('new', 'updated'))
);

CREATE TABLE lessons (
  course_id          TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  number             INTEGER NOT NULL,
  title              TEXT NOT NULL,
  header             TEXT NOT NULL,
  steps              TEXT NOT NULL,                         -- JSON: array of step texts
  exercise           TEXT NOT NULL,
  files              TEXT NOT NULL,                         -- JSON: { "minihar.py": "...", ... }
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  content_updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (course_id, number)
);

CREATE TABLE enrollments (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id  TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  source     TEXT NOT NULL DEFAULT 'free'   CHECK (source IN ('free', 'stripe', 'manual')),
  payment_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, course_id)
);
-- One payment can unlock one enrollment, never two.
CREATE UNIQUE INDEX enrollments_payment_id_key ON enrollments (payment_id) WHERE payment_id IS NOT NULL;

CREATE TABLE progress (
  user_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id TEXT NOT NULL,
  lesson    INTEGER NOT NULL,
  done_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, course_id, lesson),
  FOREIGN KEY (course_id, lesson) REFERENCES lessons (course_id, number) ON DELETE CASCADE
);

-- Where each learner stopped inside a lesson, so a session can resume at the right step.
CREATE TABLE lesson_state (
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id   TEXT NOT NULL,
  lesson      INTEGER NOT NULL,
  last_step   INTEGER NOT NULL DEFAULT 1,
  total_steps INTEGER NOT NULL DEFAULT 1,
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, course_id, lesson),
  CHECK (last_step >= 1 AND total_steps >= 1),
  FOREIGN KEY (course_id, lesson) REFERENCES lessons (course_id, number) ON DELETE CASCADE
);

-- The goal each learner sets in lesson 0 ("What agent do you want to build?").
CREATE TABLE learner_goals (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id  TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  goal       TEXT NOT NULL CHECK (length(goal) BETWEEN 3 AND 500),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, course_id)
);

-- One row for every change an admin makes. No foreign keys on purpose: the log must outlive the learner and the course.
CREATE TABLE admin_audit (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
  admin_email TEXT NOT NULL,
  action      TEXT NOT NULL CHECK (action IN ('grant', 'revoke', 'restore', 'publish', 'unpublish')),
  target_user TEXT,
  course_id   TEXT,
  detail      TEXT NOT NULL DEFAULT '{}',                  -- JSON
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX admin_audit_created_at_idx ON admin_audit (created_at DESC);

-- ---- "New" and "Updated" tags -------------------------------------------------------------------------------
-- The publish script uploads every lesson each time. Only a REAL change may move content_updated_at,
-- otherwise every learner would see "Updated" on every lesson after each publish.
CREATE TRIGGER lessons_track_change AFTER UPDATE ON lessons
WHEN NEW.content_updated_at IS OLD.content_updated_at
 AND (NEW.title IS NOT OLD.title OR NEW.header IS NOT OLD.header OR NEW.steps IS NOT OLD.steps
      OR NEW.exercise IS NOT OLD.exercise OR NEW.files IS NOT OLD.files)
BEGIN
  UPDATE lessons SET content_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
   WHERE course_id = NEW.course_id AND number = NEW.number;
END;

-- A lesson was added: tag the course "new" (unless the course itself is brand new: then all lessons arrive at once).
CREATE TRIGGER lessons_touch_course_insert AFTER INSERT ON lessons
WHEN NOT EXISTS (
  SELECT 1 FROM courses WHERE id = NEW.course_id AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 day')
)
BEGIN
  UPDATE courses SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), last_change = 'new'
   WHERE id = NEW.course_id;
END;

-- A lesson's content really changed: tag the course "updated" ("new" stays visible for a week).
CREATE TRIGGER lessons_touch_course_update AFTER UPDATE ON lessons
WHEN NEW.content_updated_at IS NOT OLD.content_updated_at
BEGIN
  UPDATE courses
     SET updated_at  = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
         last_change = CASE
           WHEN last_change = 'new' AND updated_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days') THEN 'new'
           ELSE 'updated'
         END
   WHERE id = NEW.course_id;
END;
