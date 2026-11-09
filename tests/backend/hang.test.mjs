import { test } from "node:test";
import assert from "node:assert/strict";

let built = 0;
// Fake Better Auth: the FIRST instance hangs forever (cancelled-init bug); later instances answer.
globalThis.__makeAuth = () => {
  const id = ++built;
  const hang = id === 1;
  const never = () => new Promise(() => {});
  return {
    id,
    $context: hang ? never() : Promise.resolve({}),
    handler: async () => (hang ? never() : new Response(JSON.stringify(null), { status: 200 })),
    api: { getSession: async () => (hang ? never() : { user: { id: "u1", email: "a@b.c", emailVerified: true, createdAt: "2026-01-01" } }) },
  };
};
const { handleAuthRoute, personFromSession } = await import("../../server/betterAuth.ts");
const env = () => ({ DB: globalThis.__db ??= {}, BETTER_AUTH_SECRET: "x", GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" });

test("get-session recovers from a hung auth object (retry on fresh one)", async (t) => {
  built = 0; globalThis.__db = {};
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const waits = [];
  const p = handleAuthRoute(new Request("https://x.com/api/auth/get-session"), env(), { waitUntil: (w) => waits.push(w) });
  await Promise.resolve(); t.mock.timers.tick(15_001);
  const res = await p;
  assert.equal(res.status, 200);
  assert.equal(built, 2, "hung instance dropped, fresh one built");
  t.mock.timers.reset();
});

test("a POST that hangs fails fast with 503 (no endless wait)", async (t) => {
  built = 0; globalThis.__db = {};
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const p = handleAuthRoute(new Request("https://x.com/api/auth/sign-out", { method: "POST", body: "{}" }), env());
  await Promise.resolve(); t.mock.timers.tick(15_001);
  const res = await p;
  assert.equal(res.status, 503);
  t.mock.timers.reset();
});

test("personFromSession recovers and returns the learner", async (t) => {
  built = 0; globalThis.__db = {};
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const p = personFromSession(new Request("https://x.com/api/account", { headers: { cookie: "s=1" } }), env());
  await Promise.resolve(); t.mock.timers.tick(4_001);
  const person = await p;
  assert.equal(person?.id, "u1");
  t.mock.timers.reset();
});

test("healthy auth is untouched and cached (no rebuild)", async () => {
  built = 10; globalThis.__db = {};
  const a = await personFromSession(new Request("https://x.com/a"), env());
  const b = await personFromSession(new Request("https://x.com/a"), env());
  assert.equal(a?.id, "u1"); assert.equal(b?.id, "u1");
  assert.equal(built, 11);
});
