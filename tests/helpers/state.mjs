// One shared in-memory database for every bundle (the account, courses and mcp handlers are
// bundled separately, so the instance lives on globalThis).
import { MemDb } from "../shims/memdb.mjs";
export const db = (globalThis.__testDb ??= new MemDb());
// What Cloudflare would pass to the functions (the test server sets TEST_AUTH_URL to its own address).
export const env = (globalThis.__testEnv ??= {
  ADMIN_EMAILS: "boss@example.com, Second@Example.com",
  TEST_AUTH_URL: "http://test",
  DB: {},
  // The lesson locks (server/gates.ts) are tested in tests/backend/gates.test.mjs; the older tests run with them off.
  GATES: "off",
});
