-- Subscription plans: ONE plan covers MANY courses, and replaces the price of every single course.
--
-- Before: every course had its own price (courses.price_cents / currency, country prices in course_prices) and
-- its own access period (courses.duration_months). A learner bought one course at a time.
-- Now:    an admin creates PLANS (a name, a list of features, a price, a period, and the courses the plan
--         covers). A learner subscribes to a plan and gets every course in it for the whole period.
--
-- 1. plans:         one row per plan. `features` is a JSON list of short lines shown on the pricing page.
-- 2. plan_courses:  which courses a plan covers. It is read every time access is checked, so adding a course to
--                   a plan opens it for everyone who is subscribed, and removing one closes it again.
-- 3. subscriptions: one row per (learner, plan). A renewal moves `expires_at` forward, it never adds a row.
--                   Access is checked on every request (`expires_at > now`), so no scheduled job is needed.
-- 4. orders:        a checkout is now for a plan. `plan_id` is new, and `course_id` may be empty (the old orders
--                   for single courses keep their course_id, so the history stays intact). SQLite cannot relax a
--                   NOT NULL rule in place, so the table is rebuilt with the same data.
-- 5. admin_audit:   the `action` column may now also be 'plan' (rebuilt the same way 0002 and 0005 did it).
-- 6. The old per-course pricing is removed: course_prices (country prices), courses.price_cents,
--    courses.currency and courses.duration_months.
--
-- Nobody loses a course they already have: `enrollments` (earlier purchases, free joins and admin grants) is
-- untouched and still counts. Only NEW sales go through plans.

CREATE TABLE plans (
  id              TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 64 AND id NOT GLOB '*[^a-z0-9-]*' AND id NOT GLOB '-*'),
  name            TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  features        TEXT NOT NULL DEFAULT '[]',                 -- JSON: short lines for the pricing page
  price_cents     INTEGER NOT NULL CHECK (price_cents BETWEEN 100 AND 10000000),   -- smallest unit (paise for INR)
  currency        TEXT NOT NULL CHECK (length(currency) = 3 AND currency NOT GLOB '*[^a-z]*'),
  duration_months INTEGER NOT NULL DEFAULT 1 CHECK (duration_months IN (1, 3, 6, 12)),
  published       INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  sort            INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE plan_courses (
  plan_id   TEXT NOT NULL REFERENCES plans (id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  PRIMARY KEY (plan_id, course_id)
);
CREATE INDEX plan_courses_course_idx ON plan_courses (course_id);

-- No ON DELETE rule on plan_id on purpose: a plan that still has subscribers cannot be deleted (the database
-- refuses). Hide it from sale by unpublishing it instead.
CREATE TABLE subscriptions (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  plan_id    TEXT NOT NULL REFERENCES plans (id),
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  source     TEXT NOT NULL DEFAULT 'razorpay' CHECK (source IN ('razorpay', 'manual')),
  payment_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL,
  PRIMARY KEY (user_id, plan_id)
);
CREATE INDEX subscriptions_plan_idx ON subscriptions (plan_id);
-- One payment can start one subscription period, never two.
CREATE UNIQUE INDEX subscriptions_payment_id_key ON subscriptions (payment_id) WHERE payment_id IS NOT NULL;

-- ---- orders: a checkout is for a plan ------------------------------------------------------------------
CREATE TABLE orders_new (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
  user_id           TEXT NOT NULL,
  course_id         TEXT,                                      -- old single-course orders only
  plan_id           TEXT,                                      -- new orders
  amount            INTEGER NOT NULL CHECK (amount > 0),
  currency          TEXT NOT NULL CHECK (length(currency) = 3),
  status            TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'refunded')),
  provider_order_id TEXT NOT NULL UNIQUE,
  payment_id        TEXT UNIQUE,
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  paid_at           TEXT,
  country           TEXT CHECK (country IS NULL OR (length(country) = 2 AND country NOT GLOB '*[^A-Z]*')),
  CHECK (course_id IS NOT NULL OR plan_id IS NOT NULL)
);
INSERT INTO orders_new (id, user_id, course_id, amount, currency, status, provider_order_id, payment_id, created_at, paid_at, country)
  SELECT id, user_id, course_id, amount, currency, status, provider_order_id, payment_id, created_at, paid_at, country FROM orders;
DROP TABLE orders;
ALTER TABLE orders_new RENAME TO orders;
CREATE INDEX orders_user_idx ON orders (user_id, created_at DESC);
CREATE INDEX orders_created_idx ON orders (created_at DESC);

-- ---- admin_audit: a new action, 'plan' -----------------------------------------------------------------
CREATE TABLE admin_audit_new (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
  admin_email TEXT NOT NULL,
  action      TEXT NOT NULL CHECK (action IN ('grant', 'revoke', 'restore', 'publish', 'unpublish', 'price', 'duration', 'plan')),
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

-- ---- the old per-course pricing goes away --------------------------------------------------------------
DROP TABLE course_prices;
ALTER TABLE courses DROP COLUMN price_cents;
ALTER TABLE courses DROP COLUMN currency;
ALTER TABLE courses DROP COLUMN duration_months;
