-- Country prices.
--
-- A course keeps ONE default price in courses.price_cents / courses.currency. It is what every visitor pays
-- unless the course has a row here for the visitor's country. The country comes from Cloudflare (the
-- visitor's IP address), decided on the server, never from anything the browser sends.
--
-- 1. course_prices: one row per (course, country). A country price is never free (at least 1.00): a free
--    course is a decision for everyone, so it stays on the course itself. Remove the row to use the default.
-- 2. orders.country: the country the buyer was in when the checkout started (as Cloudflare saw it), kept with the
--    money record, also when the default price applied. NULL when Cloudflare did not know the country.
--
-- Money rules match the courses table: smallest unit (paise for INR), currency is 3 lowercase letters.
-- The CHECK rules are the last line of defence if a bug or a bad script ever tries to save a wrong row.

CREATE TABLE course_prices (
  course_id   TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  country     TEXT NOT NULL CHECK (length(country) = 2 AND country NOT GLOB '*[^A-Z]*'),   -- ISO 3166-1 alpha-2, upper case
  price_cents INTEGER NOT NULL CHECK (price_cents BETWEEN 100 AND 10000000),
  currency    TEXT NOT NULL CHECK (length(currency) = 3 AND currency NOT GLOB '*[^a-z]*'),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (course_id, country)
);
CREATE INDEX course_prices_country_idx ON course_prices (country);

ALTER TABLE orders ADD COLUMN country TEXT CHECK (country IS NULL OR (length(country) = 2 AND country NOT GLOB '*[^A-Z]*'));
