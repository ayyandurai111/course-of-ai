-- Free trial enrollment.
--
-- A learner can press "Free enroll" on a paid course. That does NOT open the whole course: it only saves
-- "this learner joined the free trial", so the course shows in My courses with a "Free trial" ribbon.
-- The lessons that stay open are still decided by FREE_TRIAL_LAST_LESSON (server/order.ts), and the rest of
-- the course still opens only after a verified payment (a row in `enrollments`).
-- Buying the course later changes nothing here: the paid enrollment wins and the trial row is just ignored.

CREATE TABLE trial_enrollments (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id  TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, course_id)
);
