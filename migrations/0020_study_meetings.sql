-- Group study meetings: a named meeting for ONE team plan, about one course, now or at a set time.
-- The people picked for it are listed in meeting_members; the creator is always in it. A meeting never unlocks
-- anything: every person still opens the lesson through the normal course-access check, and every call to the
-- meeting re-checks that the person is (still) on the team that owns it.
-- starts_at and created_at are milliseconds since 1970. A meeting is open from 10 minutes before it starts
-- until 4 hours after (see server/meetings.ts); its call and "follow the leader" rows use plan_id = 'm-<id>'
-- in study_peers, study_signals and study_sessions, so every meeting has its own room.
CREATE TABLE meetings (
  id         TEXT PRIMARY KEY CHECK (length(id) = 20 AND id NOT GLOB '*[^a-f0-9]*'),
  owner_id   TEXT NOT NULL,
  plan_id    TEXT NOT NULL,
  creator_id TEXT NOT NULL,
  title      TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 60),
  course_id  TEXT NOT NULL CHECK (length(course_id) BETWEEN 1 AND 64),
  starts_at  INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX meetings_creator_idx ON meetings (creator_id, starts_at);
CREATE INDEX meetings_team_idx ON meetings (owner_id, plan_id, starts_at);

CREATE TABLE meeting_members (
  meeting_id TEXT NOT NULL REFERENCES meetings (id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL,
  PRIMARY KEY (meeting_id, user_id)
);
CREATE INDEX meeting_members_user_idx ON meeting_members (user_id);
