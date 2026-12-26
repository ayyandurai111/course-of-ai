-- One row each time a buyer frees a seat that someone could have used. Used to limit seat swapping.
CREATE TABLE plan_member_removals (
  id         INTEGER PRIMARY KEY,
  owner_id   TEXT NOT NULL,
  plan_id    TEXT NOT NULL,
  removed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (owner_id, plan_id) REFERENCES subscriptions (user_id, plan_id) ON DELETE CASCADE
);
CREATE INDEX plan_member_removals_idx ON plan_member_removals (owner_id, plan_id, removed_at);
