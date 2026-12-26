-- Group study: where the leader of a team's study session is (course, lesson, step), so the others can follow.
-- One row per team plan. No lesson content is stored: every follower still opens the lesson through the normal
-- access check, so this table can never unlock anything. updated_at is a heartbeat in milliseconds: when the leader
-- goes quiet for a while, anyone on the team may take over.
CREATE TABLE study_sessions (
  owner_id   TEXT NOT NULL,
  plan_id    TEXT NOT NULL,
  host_id    TEXT NOT NULL,
  host_name  TEXT NOT NULL DEFAULT '' CHECK (length(host_name) <= 40),
  course_id  TEXT NOT NULL DEFAULT '' CHECK (length(course_id) <= 64),
  lesson     INTEGER NOT NULL DEFAULT 0 CHECK (lesson BETWEEN 0 AND 1000),
  step       INTEGER NOT NULL DEFAULT 1 CHECK (step BETWEEN 1 AND 200),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner_id, plan_id)
);
