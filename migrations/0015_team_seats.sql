-- Team seats: one subscription can cover several accounts. `seats` counts the buyer too (1 = only the buyer).
ALTER TABLE plans ADD COLUMN seats INTEGER NOT NULL DEFAULT 1 CHECK (seats BETWEEN 1 AND 100);

-- People the buyer added by email. No access is copied: it is worked out from the buyer's subscription on every check.
CREATE TABLE plan_members (
  owner_id   TEXT NOT NULL,
  plan_id    TEXT NOT NULL,
  email      TEXT NOT NULL CHECK (email = lower(email) AND length(email) BETWEEN 3 AND 254),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (owner_id, plan_id, email),
  FOREIGN KEY (owner_id, plan_id) REFERENCES subscriptions (user_id, plan_id) ON DELETE CASCADE
);
CREATE INDEX plan_members_email_idx ON plan_members (email);
