-- Course access duration.
--
-- 1. courses.duration_months: how long a learner keeps a course after getting it. Only two choices exist:
--    6 (six months) or 12 (one year). New courses start at 12. An admin changes it in Admin > Courses.
-- 2. enrollments.expires_at: the moment this learner's access ends (ISO 8601 UTC text). It is fixed when the
--    enrollment is created (purchase, free enroll, or admin grant): start + the course's duration at that time.
--    Changing a course's duration later therefore never shortens or extends access people already have.
--    NULL = no end date. Every enrollment that existed before this migration stays NULL (nobody loses a
--    course they already own).
--    Access is checked on every request (`expires_at > now`), so no scheduled job is needed: the course turns
--    off at the exact second, and buying (or enrolling in) it again starts a new period.
-- 3. admin_audit: the `action` column may now also be 'duration'. SQLite cannot change a CHECK rule in place,
--    so the table is rebuilt with the same data (the same way 0002 did it).

ALTER TABLE courses ADD COLUMN duration_months INTEGER NOT NULL DEFAULT 12 CHECK (duration_months IN (6, 12));
ALTER TABLE enrollments ADD COLUMN expires_at TEXT;
CREATE INDEX enrollments_expires_idx ON enrollments (expires_at) WHERE expires_at IS NOT NULL;

CREATE TABLE admin_audit_new (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
  admin_email TEXT NOT NULL,
  action      TEXT NOT NULL CHECK (action IN ('grant', 'revoke', 'restore', 'publish', 'unpublish', 'price', 'duration')),
  target_user TEXT,
  course_id   TEXT,
  detail      TEXT NOT NULL DEFAULT '{}',
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
INSERT INTO admin_audit_new (id, admin_email, action, target_user, course_id, detail, created_at)
  SELECT id, admin_email, action, target_user, course_id, detail, created_at FROM admin_audit;
DROP TABLE admin_audit;
ALTER TABLE admin_audit_new RENAME TO admin_audit;
CREATE INDEX admin_audit_created_at_idx ON admin_audit (created_at DESC);
