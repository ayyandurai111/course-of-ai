// Prints the SQL Better Auth needs, given our config. Run: node --experimental-transform-types scripts/gen-auth-schema.mjs
// Used once to write migrations/0004_better_auth.sql; kept so the migration can be checked after a Better Auth upgrade.
import { getMigrations } from "better-auth/db/migration";
import { createAuth } from "../server/betterAuth.ts";
import { createD1 } from "../tests/shims/d1-sqlite.mjs";

const DB = createD1();
// The table we already have (0001), so the generator only reports what is missing.
DB.sqlite.exec(
  `CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), last_sign_in_at TEXT)`,
);
const auth = createAuth(
  {
    DB,
    BETTER_AUTH_SECRET: "x".repeat(32),
    GOOGLE_CLIENT_ID: "id",
    GOOGLE_CLIENT_SECRET: "s",
  },
  "https://example.com",
);
const { toBeCreated, toBeAdded, compileMigrations } = await getMigrations(
  auth.options,
);
console.error(
  "create:",
  toBeCreated.map((t) => t.table),
  "add:",
  toBeAdded.map((t) => t.table),
);
console.log(await compileMigrations());
