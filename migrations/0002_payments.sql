-- Paid courses (Razorpay).
--
-- 1. orders: one row for every checkout a learner starts. Money records are kept even if the learner
--    is deleted, so there are no foreign keys here on purpose (the same reason admin_audit has none).
-- 2. enrollments: the `source` column may now also be 'razorpay'.
-- 3. admin_audit: the `action` column may now also be 'price' (an admin changed a course price).
--
-- SQLite cannot change a CHECK rule in place, so the two tables are rebuilt with the same data.

CREATE TABLE orders (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
  user_id           TEXT NOT NULL,
  course_id         TEXT NOT NULL,
  amount            INTEGER NOT NULL CHECK (amount > 0),     -- smallest unit (paise for INR)
  currency          TEXT NOT NULL CHECK (length(currency) = 3),
  status            TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'refunded')),
  provider_order_id TEXT NOT NULL UNIQUE,                    -- Razorpay order id (order_...)
  payment_id        TEXT UNIQUE,                             -- Razorpay payment id (pay_...), set when paid
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  paid_at           TEXT
);
CREATE INDEX orders_user_idx ON orders (user_id, created_at DESC);
CREATE INDEX orders_created_idx ON orders (created_at DESC);

CREATE TABLE enrollments_new (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id  TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  source     TEXT NOT NULL DEFAULT 'free'   CHECK (source IN ('free', 'stripe', 'razorpay', 'manual')),
  payment_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, course_id)
);
INSERT INTO enrollments_new (user_id, course_id, status, source, payment_id, created_at)
  SELECT user_id, course_id, status, source, payment_id, created_at FROM enrollments;
DROP TABLE enrollments;
ALTER TABLE enrollments_new RENAME TO enrollments;
CREATE UNIQUE INDEX enrollments_payment_id_key ON enrollments (payment_id) WHERE payment_id IS NOT NULL;

CREATE TABLE admin_audit_new (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
  admin_email TEXT NOT NULL,
  action      TEXT NOT NULL CHECK (action IN ('grant', 'revoke', 'restore', 'publish', 'unpublish', 'price')),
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
