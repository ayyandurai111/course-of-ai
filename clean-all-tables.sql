-- clean-all-tables.sql
-- Deletes ALL rows from ALL tables. The tables themselves stay. This cannot be undone.
-- Database: Cloudflare D1 (SQLite). SQLite has no TRUNCATE, so we use DELETE, children first.
--
-- Back up first:   npx wrangler d1 export course-of-ai --remote --output=backup.sql
-- Run on live DB:  npx wrangler d1 execute course-of-ai --remote --file=clean-all-tables.sql
-- Run on local DB: npx wrangler d1 execute course-of-ai --local  --file=clean-all-tables.sql

-- 1. Better Auth: sign-in tokens and OAuth (children first)
DELETE FROM "oauthAccessToken";
DELETE FROM "oauthRefreshToken";
DELETE FROM "oauthConsent";
DELETE FROM "oauthClientResource";
DELETE FROM "oauthClientAssertion";
DELETE FROM "oauthResource";
DELETE FROM "oauthClient";
DELETE FROM "session";
DELETE FROM "account";
DELETE FROM "verification";
DELETE FROM "jwks";

-- 2. Learner data
DELETE FROM progress;
DELETE FROM lesson_state;
DELETE FROM visual_state;
DELETE FROM visual_progress;
DELETE FROM learner_goals;
DELETE FROM trial_enrollments;
DELETE FROM enrollments;
DELETE FROM orders;
DELETE FROM admin_audit;

-- 3. Course data
DELETE FROM course_prices;
DELETE FROM lessons;
DELETE FROM courses;

-- 4. Users last
DELETE FROM users;
