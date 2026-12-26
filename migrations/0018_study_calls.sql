-- Group study video call: the website's own WebRTC call. The browsers send video and sound straight to each other;
-- these two tables only carry the short "how do I reach you" messages (signalling) while a call is being set up.
-- study_peers:   who is in a team's call right now (a heartbeat in milliseconds; rows go quiet after about 30 s).
-- study_signals: messages from one peer to another, deleted once the receiver has read them.
CREATE TABLE study_peers (
  owner_id TEXT NOT NULL,
  plan_id  TEXT NOT NULL,
  peer     TEXT NOT NULL CHECK (length(peer) BETWEEN 8 AND 32 AND peer NOT GLOB '*[^a-f0-9]*'),
  user_id  TEXT NOT NULL,
  name     TEXT NOT NULL DEFAULT '' CHECK (length(name) <= 40),
  seen_at  INTEGER NOT NULL,
  PRIMARY KEY (owner_id, plan_id, peer)
);
CREATE INDEX study_peers_user_idx ON study_peers (owner_id, plan_id, user_id);

CREATE TABLE study_signals (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id   TEXT NOT NULL,
  plan_id    TEXT NOT NULL,
  from_peer  TEXT NOT NULL,
  to_peer    TEXT NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('offer', 'answer', 'ice')),
  payload    TEXT NOT NULL CHECK (length(payload) <= 12000),
  created_at INTEGER NOT NULL
);
CREATE INDEX study_signals_to_idx ON study_signals (owner_id, plan_id, to_peer, id);
