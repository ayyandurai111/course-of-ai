// The website's session check (server/session.ts) with nothing faked: real SQLite, sessions made by the real
// Better Auth, and sign-out through its real routes.
//   node --experimental-transform-types --test tests/backend/session.test.mjs
import { test, before, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { serializeSignedCookie } from "better-call";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { getAuth, handleAuthRoute } from "../../server/betterAuth.ts";
import { handleSession, personFromSession } from "../../server/session.ts";
import { handleAccount } from "../../server/account.ts";

const SITE = "https://site.test";
const SECRET = "test-secret-test-secret-test-secret-1234";
const DAY = 86_400_000;
const NAME = "__Secure-better-auth.session_token";

let d1, env;
const one = (q, ...p) => d1.sqlite.prepare(q).get(...p);
const run = (q, ...p) => d1.sqlite.prepare(q).run(...p);

before(() => {
  d1 = createD1();
  const dir = new URL("../../migrations/", import.meta.url);
  for (const f of readdirSync(dir)
    .filter((n) => n.endsWith(".sql"))
    .sort())
    d1.sqlite.exec(readFileSync(new URL(f, dir), "utf8"));
  env = {
    DB: d1,
    BETTER_AUTH_SECRET: SECRET,
    GOOGLE_CLIENT_ID: "client-id.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "client-secret",
  };
});

let n = 0;
async function learner(site = SITE) {
  const id = crypto.randomUUID();
  const email = `learner${++n}@example.com`;
  const now = new Date().toISOString();
  run(
    "INSERT INTO users (id, email, name, email_verified, created_at, updated_at) VALUES (?,?,?,1,?,?)",
    id,
    email,
    "Learner",
    now,
    now,
  );
  return { id, email, ...(await login(id, site)) };
}
async function login(userId, site = SITE) {
  const ctx = await getAuth(env, site).$context;
  const session = await ctx.internalAdapter.createSession(userId);
  const signed = await serializeSignedCookie(
    ctx.authCookies.sessionToken.name,
    session.token,
    SECRET,
  );
  return { token: session.token, cookie: signed.split(";")[0] };
}

const request = (cookie, { url = SITE + "/api/session", ...init } = {}) =>
  new Request(url, {
    ...init,
    headers: { ...(cookie ? { cookie } : {}), ...init.headers },
  });
const who = (cookie, opts) => personFromSession(request(cookie, opts), env);
const ask = async (cookie, opts) => {
  const res = await handleSession(request(cookie, opts), env);
  return { res, body: await res.json() };
};
// A database that must not be asked anything.
const noDb = () => ({
  ...env,
  DB: {
    prepare() {
      throw new Error("the database was queried");
    },
  },
});

describe("a good cookie", () => {
  test("the cookie Better Auth makes is accepted", async () => {
    const a = await learner();
    const person = await who(a.cookie);
    assert.equal(person.id, a.id);
    assert.equal(person.email, a.email);
    assert.equal(person.emailVerified, true);
    assert.deepEqual(person.providers, ["google"]);
  });

  test("/api/session answers with the learner and never with the token", async () => {
    const a = await learner();
    const { res, body } = await ask(a.cookie);
    assert.equal(res.status, 200);
    assert.equal(body.user.id, a.id);
    assert.ok(body.session.id);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.ok(!JSON.stringify(body).includes(a.token));
  });

  test("on http (local work) the cookie without __Secure- works", async () => {
    const a = await learner("http://localhost:8788");
    assert.ok(a.cookie.startsWith("better-auth.session_token="));
    const url = "http://localhost:8788/api/session";
    assert.equal((await who(a.cookie, { url })).id, a.id);
  });

  test("/api/account accepts it", async () => {
    const a = await learner();
    const res = await handleAccount(
      request(a.cookie, {
        url: SITE + "/api/account",
        method: "POST",
        body: JSON.stringify({ action: "status" }),
      }),
      env,
    );
    assert.equal(res.status, 200);
  });
});

describe("ATTACK: cookies that must be refused without touching the database", () => {
  test("missing, unsigned, altered, wrongly signed or broken", async () => {
    const a = await learner();
    const b = await learner();
    const [token, signature] = decodeURIComponent(
      a.cookie.slice(NAME.length + 1),
    ).split(".");
    const flipped = (signature[0] === "A" ? "B" : "A") + signature.slice(1);
    const otherSecret = (
      await serializeSignedCookie(NAME, a.token, "another-secret-".repeat(3))
    ).split(";")[0];
    const bad = [
      "",
      `${NAME}=`,
      `${NAME}=${token}`,
      `${NAME}=${token}.`,
      `${NAME}=.${signature}`,
      `${NAME}=${token}.${encodeURIComponent(flipped)}`,
      `${NAME}=${token}.${encodeURIComponent(signature.slice(0, -2))}`,
      `${NAME}=${b.token}.${encodeURIComponent(signature)}`,
      `${NAME}=%E0%A4%A`,
      `${NAME}=${"x".repeat(5000)}`,
      otherSecret,
      // The unprefixed name must not work on https: a plain http page could have planted it.
      a.cookie.replace("__Secure-", ""),
      "x" + a.cookie,
    ];
    for (const cookie of bad)
      assert.equal(
        await personFromSession(request(cookie), noDb()),
        null,
        cookie.slice(0, 80),
      );
  });

  test("a second cookie of the same name cannot override the first", async () => {
    const a = await learner();
    assert.equal(await who(`${NAME}=junk; ${a.cookie}`), null);
    assert.equal((await who(`other=1; ${a.cookie}; ${NAME}=junk`)).id, a.id);
  });

  test("a request from another website is not the learner's own", async () => {
    const a = await learner();
    for (const origin of ["https://evil.test", "null", "http://site.test"])
      assert.equal(await who(a.cookie, { headers: { origin } }), null, origin);
    assert.equal((await who(a.cookie, { headers: { origin: SITE } })).id, a.id);
  });

  test("a bearer token is not a website session", async () => {
    const a = await learner();
    const headers = { authorization: "Bearer " + a.token };
    assert.equal(await who("", { headers }), null);
  });
});

describe("sessions that are over", () => {
  const setExpiry = (token, value) =>
    run('UPDATE "session" SET expiresAt = ? WHERE token = ?', value, token);

  test("expired, or with a date that cannot be read", async () => {
    const a = await learner();
    for (const value of [new Date(Date.now() - 1000).toISOString(), "soon"]) {
      setExpiry(a.token, value);
      assert.equal(await who(a.cookie), null, value);
      const { res, body } = await ask(a.cookie);
      assert.equal(body, null);
      assert.equal(res.headers.get("set-cookie"), null);
    }
  });

  test("a removed session, or a removed learner, stops at once", async () => {
    const a = await learner();
    assert.ok(await who(a.cookie));
    run('DELETE FROM "session" WHERE token = ?', a.token);
    assert.equal(await who(a.cookie), null);
    const b = await learner();
    run("DELETE FROM users WHERE id = ?", b.id);
    assert.equal(await who(b.cookie), null);
  });

  const post = (path, cookie, body = {}) =>
    handleAuthRoute(
      new Request(SITE + "/api/auth" + path, {
        method: "POST",
        headers: { cookie, origin: SITE, "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      env,
    );

  test("Better Auth's sign-out ends it for our check", async () => {
    const a = await learner();
    assert.equal((await post("/sign-out", a.cookie)).status, 200);
    assert.equal(await who(a.cookie), null);
  });

  test("'sign out all other devices' ends the others only", async () => {
    const a = await learner();
    const phone = await login(a.id);
    const res = await post("/revoke-other-sessions", a.cookie);
    assert.equal(res.status, 200);
    assert.equal(await who(phone.cookie), null);
    assert.equal((await who(a.cookie)).id, a.id);
  });
});

describe("extending a session that is in use", () => {
  const expiry = (token) =>
    Date.parse(
      one('SELECT expiresAt FROM "session" WHERE token = ?', token).expiresAt,
    );
  const age = (token, days) =>
    run(
      'UPDATE "session" SET expiresAt = ? WHERE token = ?',
      new Date(Date.now() + (30 - days) * DAY).toISOString(),
      token,
    );

  test("not within the first day", async () => {
    const a = await learner();
    age(a.token, 0.9);
    const before = expiry(a.token);
    const { res } = await ask(a.cookie);
    assert.equal(res.headers.get("set-cookie"), null);
    assert.equal(expiry(a.token), before);
  });

  test("after a day: 30 new days in the database and in the cookie", async () => {
    const a = await learner();
    age(a.token, 2);
    const { res } = await ask(a.cookie);
    assert.ok(expiry(a.token) > Date.now() + 29.9 * DAY);
    const set = res.headers.get("set-cookie");
    assert.ok(set.startsWith(a.cookie + ";"), "same signed value");
    for (const part of [
      "Max-Age=2592000",
      "Path=/",
      "HttpOnly",
      "Secure",
      "SameSite=Lax",
    ])
      assert.ok(set.includes(part), part);
    assert.equal((await who(set.split(";")[0])).id, a.id);
  });

  test("the account API does not extend (it could not renew the cookie with it)", async () => {
    const a = await learner();
    age(a.token, 2);
    const before = expiry(a.token);
    assert.ok(await who(a.cookie));
    assert.equal(expiry(a.token), before);
  });

  test("Better Auth still reads a session we extended", async () => {
    const a = await learner();
    age(a.token, 2);
    await ask(a.cookie);
    const found = await getAuth(env, SITE).api.getSession({
      headers: new Headers({ cookie: a.cookie }),
    });
    assert.equal(found.user.id, a.id);
  });
});

describe("failures", () => {
  test("a database failure is an error, not 'signed out'", async () => {
    const a = await learner();
    await assert.rejects(personFromSession(request(a.cookie), noDb()));
    const res = await handleSession(request(a.cookie), noDb());
    assert.equal(res.status, 503);
    assert.equal(res.headers.get("set-cookie"), null);
  });

  test("no secret configured: nobody gets in", async () => {
    const a = await learner();
    await assert.rejects(
      personFromSession(request(a.cookie), {
        ...env,
        BETTER_AUTH_SECRET: "",
      }),
    );
  });

  test("only GET", async () => {
    const res = await handleSession(request("", { method: "POST" }), env);
    assert.equal(res.status, 405);
  });
});
