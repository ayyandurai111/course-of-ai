// The REAL sign-in code (Better Auth + our OAuth server for AI apps) on real SQLite, with no stand-ins.
// Only Google itself cannot be called from a test, so a learner's login is created directly in the database
// (exactly the rows Google's callback would write). Everything after that is real: the signed cookie, the
// account API, the OAuth sign-in of an AI app (register, authorize, Allow, token) and the /mcp door.
//   node --experimental-transform-types --test tests/backend/better-auth.test.mjs
import { test, before, describe } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { serializeSignedCookie } from "better-call";
import {
  getAuth,
  handleAuthRoute,
  handleWellKnown,
} from "../../server/betterAuth.ts";
import { handleAccount } from "../../server/account.ts";
import { handleMcp } from "../../server/mcp.ts";

process.env.FAKE_AUTH_NO_REGISTER = "1";
const SITE = "https://site.test";
const SECRET = "test-secret-test-secret-test-secret-1234";
const mig = (n) =>
  readFileSync(new URL(`../../migrations/${n}`, import.meta.url), "utf8");

let d1, env;
const one = (q, ...p) => d1.sqlite.prepare(q).get(...p);

before(() => {
  d1 = createD1();
  // Every migration, in order (the same as `wrangler d1 migrations apply`). A fixed short list left this test on a
  // schema older than the code: `lessons.exercise` was still NOT NULL, so the setup failed and no test ran.
  for (const f of readdirSync(new URL("../../migrations/", import.meta.url))
    .filter((n) => n.endsWith(".sql"))
    .sort())
    d1.sqlite.exec(mig(f));
  env = {
    DB: d1,
    BETTER_AUTH_SECRET: SECRET,
    GOOGLE_CLIENT_ID: "client-id.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "client-secret",
    ADMIN_EMAILS: "boss@example.com",
  };
  d1.sqlite.exec(
    `INSERT INTO courses (id, title, description, published) VALUES ('c1', 'Course one', 'x', 1);
     INSERT INTO lessons (course_id, number, title, header, steps, files) VALUES ('c1', 0, 'L0', 'h', '["a"]', '{}');`,
  );
});

// A learner who already exists (signed in before, with the old sign-in), and the login Google would have created.
async function learner(email, id = crypto.randomUUID()) {
  const now = new Date().toISOString();
  d1.sqlite
    .prepare(
      "INSERT INTO users (id, email, name, email_verified, created_at, updated_at) VALUES (?,?,?,?,?,?)",
    )
    .run(id, email, email.split("@")[0], 1, now, now);
  d1.sqlite
    .prepare(
      "INSERT INTO account (id, accountId, providerId, userId, createdAt, updatedAt) VALUES (?,?,?,?,?,?)",
    )
    .run(crypto.randomUUID(), "google-" + id, "google", id, now, now);
  const ctx = await getAuth(env, SITE).$context;
  const session = await ctx.internalAdapter.createSession(id);
  const cookie = await serializeSignedCookie(
    ctx.authCookies.sessionToken.name,
    session.token,
    SECRET,
  );
  return { id, email, cookie: cookie.split(";")[0] };
}

const account = (who, body, headers = {}) =>
  handleAccount(
    new Request(SITE + "/api/account", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(who ? { cookie: who.cookie } : {}),
        ...headers,
      },
      body: JSON.stringify(body),
    }),
    env,
  );

describe("website door: the signed session cookie", () => {
  test("a learner with a real session cookie is recognised, and keeps the id they already had", async () => {
    const alice = await learner(
      "alice@example.com",
      "11111111-1111-4111-8111-111111111111",
    );
    const res = await account(alice, { action: "status" });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).isAdmin, false);
    assert.equal(
      one("SELECT COUNT(*) n FROM users WHERE email = 'alice@example.com'").n,
      1,
    );
  });
  test("no cookie, a forged cookie, a cookie with a changed value, and a bearer token are all refused", async () => {
    const bob = await learner("bob@example.com");
    assert.equal((await account(null, { action: "status" })).status, 401);
    assert.equal(
      (
        await account(
          { cookie: "better-auth.session_token=forged.value" },
          { action: "status" },
        )
      ).status,
      401,
    );
    const tampered = {
      cookie: bob.cookie.replace(
        /^(.*?=)(.)/,
        (_, a, c) => a + (c === "a" ? "b" : "a"),
      ),
    };
    assert.equal((await account(tampered, { action: "status" })).status, 401);
    const bearer = await account(
      null,
      { action: "status" },
      { authorization: "Bearer " + bob.cookie.split("=")[1] },
    );
    assert.equal(
      bearer.status,
      401,
      "a bearer header never opens the website API",
    );
  });
  test("a request that another website triggers (foreign Origin) is not the learner's own", async () => {
    const carol = await learner("carol@example.com");
    assert.equal(
      (
        await account(
          carol,
          { action: "status" },
          { origin: "https://evil.example" },
        )
      ).status,
      401,
    );
    assert.equal(
      (await account(carol, { action: "status" }, { origin: SITE })).status,
      200,
    );
  });
  test("a signed-out session stops working at once", async () => {
    const dan = await learner("dan@example.com");
    assert.equal((await account(dan, { action: "status" })).status, 200);
    d1.sqlite.prepare("DELETE FROM session WHERE userId = ?").run(dan.id);
    assert.equal((await account(dan, { action: "status" })).status, 401);
  });
  test("only a confirmed address from ADMIN_EMAILS is an admin", async () => {
    const boss = await learner("boss@example.com");
    assert.equal(
      (await (await account(boss, { action: "status" })).json()).isAdmin,
      true,
    );
    const notVerified = await learner("boss2@example.com");
    d1.sqlite
      .prepare("UPDATE users SET email_verified = 0 WHERE id = ?")
      .run(notVerified.id);
    env.ADMIN_EMAILS = "boss@example.com, boss2@example.com";
    assert.equal(
      (await (await account(notVerified, { action: "status" })).json()).isAdmin,
      false,
    );
    env.ADMIN_EMAILS = "boss@example.com";
  });
});

describe("Google sign-in start", () => {
  test("Continue with Google sends the browser to Google with state and PKCE, and our own redirect address", async () => {
    const res = await handleAuthRoute(
      new Request(SITE + "/api/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json", origin: SITE },
        body: JSON.stringify({ provider: "google", callbackURL: "/dashboard" }),
      }),
      env,
    );
    assert.equal(res.status, 200);
    const { url, redirect } = await res.json();
    assert.equal(redirect, true);
    const g = new URL(url);
    assert.equal(
      g.origin + g.pathname,
      "https://accounts.google.com/o/oauth2/v2/auth",
    );
    assert.equal(g.searchParams.get("client_id"), env.GOOGLE_CLIENT_ID);
    assert.equal(
      g.searchParams.get("redirect_uri"),
      SITE + "/api/auth/callback/google",
    );
    assert.ok(g.searchParams.get("state"), "state is set");
    assert.ok(g.searchParams.get("code_challenge"), "PKCE is on");
    assert.equal(g.searchParams.get("prompt"), "select_account");
  });
  test("a request from another website that carries the learner's cookie is refused (sign out, consent...)", async () => {
    const gus = await learner("gus@example.com");
    const res = await handleAuthRoute(
      new Request(SITE + "/api/auth/sign-in/social", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
          cookie: gus.cookie,
        },
        body: JSON.stringify({ provider: "google", callbackURL: "/dashboard" }),
      }),
      env,
    );
    assert.ok(res.status === 403 || res.status === 401, `status ${res.status}`);
  });
});

describe("AI apps: our own OAuth server and the /mcp door", () => {
  const b64u = (b) => Buffer.from(b).toString("base64url");
  const redirectUri = "http://127.0.0.1:33418/callback";

  async function connectApp() {
    // 1. The app registers itself (RFC 7591), like Claude Code and Cursor do.
    const reg = await handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_name: "Test AI app",
          redirect_uris: [redirectUri],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
        }),
      }),
      env,
    );
    assert.equal(reg.status, 201, await reg.clone().text());
    const client = await reg.json();
    // 2. It sends the learner to authorize (PKCE).
    const verifier = b64u(randomBytes(32));
    const challenge = b64u(createHash("sha256").update(verifier).digest());
    const authorize = new URL(SITE + "/api/auth/oauth2/authorize");
    for (const [k, v] of Object.entries({
      client_id: client.client_id,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid offline_access",
      state: "xyz",
      code_challenge: challenge,
      code_challenge_method: "S256",
      resource: SITE + "/mcp",
    }))
      authorize.searchParams.set(k, v);
    return { client, verifier, authorize };
  }

  test("signed out: the app is sent to our login page. signed in: to our Allow page. Allow gives a code, the code gives a token, the token opens /mcp", async () => {
    const eve = await learner("eve@example.com");
    const { client, verifier, authorize } = await connectApp();

    const signedOut = await handleAuthRoute(new Request(authorize), env);
    assert.equal(signedOut.status, 302);
    assert.equal(
      new URL(signedOut.headers.get("location"), SITE).pathname,
      "/oauth/login",
    );

    const toConsent = await handleAuthRoute(
      new Request(authorize, { headers: { cookie: eve.cookie } }),
      env,
    );
    assert.equal(toConsent.status, 302);
    const consentUrl = new URL(toConsent.headers.get("location"), SITE);
    assert.equal(consentUrl.pathname, "/oauth/consent");
    assert.equal(consentUrl.searchParams.get("client_id"), client.client_id);
    assert.equal(
      consentUrl.searchParams.get("redirect_uri"),
      redirectUri,
      "the address it returns to is in the signed query",
    );

    // The Allow page reads who is asking, then the learner clicks Allow.
    const info = await handleAuthRoute(
      new Request(
        SITE + "/api/auth/oauth2/public-client?client_id=" + client.client_id,
        {
          headers: { cookie: eve.cookie },
        },
      ),
      env,
    );
    assert.equal(info.status, 200);
    assert.equal((await info.json()).client_name, "Test AI app");
    const allow = await handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: eve.cookie,
          origin: SITE,
        },
        body: JSON.stringify({
          accept: true,
          oauth_query: consentUrl.search.slice(1),
        }),
      }),
      env,
    );
    assert.equal(allow.status, 200, await allow.clone().text());
    const back = new URL((await allow.json()).url);
    assert.equal(back.origin + back.pathname, redirectUri);
    assert.equal(back.searchParams.get("state"), "xyz");
    const code = back.searchParams.get("code");
    assert.ok(code);

    // The app trades the code (and its PKCE secret) for tokens.
    const tokenRes = await handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: client.client_id,
          code_verifier: verifier,
          resource: SITE + "/mcp",
        }),
      }),
      env,
    );
    assert.equal(tokenRes.status, 200, await tokenRes.clone().text());
    const tokens = await tokenRes.json();
    assert.match(
      tokens.access_token,
      /^[\w-]+\.[\w-]+\.[\w-]+$/,
      "a signed JWT",
    );

    // Refreshing works, and the token stays tied to this learner.
    assert.ok(tokens.refresh_token, "offline_access gives a refresh token");
    const refreshed = await handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: tokens.refresh_token,
          client_id: client.client_id,
          resource: SITE + "/mcp",
        }),
      }),
      env,
    );
    assert.equal(refreshed.status, 200, await refreshed.clone().text());

    // /mcp accepts the token and knows who it belongs to.
    const rpc = (token, method = "tools/list") =>
      handleMcp(
        new Request(SITE + "/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
            ...(token ? { authorization: "Bearer " + token } : {}),
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} }),
        }),
        env,
      );
    assert.equal((await rpc(tokens.access_token)).status, 200);
    assert.equal((await rpc(null)).status, 401);
    assert.equal((await rpc("not.a.token")).status, 401);
    const parts = tokens.access_token.split(".");
    assert.equal(
      (await rpc(parts[0] + "." + parts[1] + ".AAAA")).status,
      401,
      "a changed signature is refused",
    );

    // The app's token is for /mcp only: it never opens the website API (admin, checkout...).
    const asSite = await account(
      null,
      { action: "status" },
      { authorization: "Bearer " + tokens.access_token },
    );
    assert.equal(asSite.status, 401);

    // The same code cannot be used twice (and a replayed code cancels what it already gave out).
    const again = await handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: client.client_id,
          code_verifier: verifier,
          resource: SITE + "/mcp",
        }),
      }),
      env,
    );
    assert.notEqual(again.status, 200);
  });

  test("Deny sends the app back with an error, and no token", async () => {
    const fay = await learner("fay@example.com");
    const { authorize } = await connectApp();
    const toConsent = await handleAuthRoute(
      new Request(authorize, { headers: { cookie: fay.cookie } }),
      env,
    );
    const consentUrl = new URL(toConsent.headers.get("location"), SITE);
    const deny = await handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: fay.cookie,
          origin: SITE,
        },
        body: JSON.stringify({
          accept: false,
          oauth_query: consentUrl.search.slice(1),
        }),
      }),
      env,
    );
    const back = new URL((await deny.json()).url);
    assert.equal(back.searchParams.get("error"), "access_denied");
    assert.equal(back.searchParams.get("code"), null);
  });

  // Cloudflare error 1101 on /api/auth/oauth2/authorize and on /.well-known/oauth-authorization-server:
  // a cached Better Auth object kept a promise from a request that had ended, and newer runtimes THROW when
  // another request awaits it ("This promise was created by a request that has since ended"). Same answer as for
  // a hang: drop the object, build a fresh one, answer.
  const STALE =
    "This promise was created by a request that has since ended, so it can never settle.";
  const poison = () => {
    const auth = getAuth(env, SITE);
    const real = auth.handler;
    auth.handler = async () => {
      throw new Error(STALE);
    };
    return { auth, restore: () => (auth.handler = real) };
  };

  test("the discovery document survives a stale cached Better Auth object", async () => {
    const { auth, restore } = poison();
    try {
      const res = await handleWellKnown(
        new Request(SITE + "/.well-known/oauth-authorization-server/api/auth"),
        env,
        "oauth-authorization-server",
      );
      assert.equal(res.status, 200);
      assert.equal((await res.json()).issuer, SITE + "/api/auth");
      assert.notEqual(
        getAuth(env, SITE),
        auth,
        "the stale object is thrown away",
      );
    } finally {
      restore();
    }
  });

  test("a GET to /api/auth (authorize...) survives a stale object by retrying on a fresh one", async () => {
    const { auth, restore } = poison();
    try {
      const res = await handleAuthRoute(
        new Request(SITE + "/api/auth/.well-known/oauth-authorization-server"),
        env,
      );
      assert.equal(res.status, 200);
      assert.notEqual(getAuth(env, SITE), auth);
    } finally {
      restore();
    }
  });

  test("a POST on a stale object answers 503 (not an exception), and the next request is fine", async () => {
    const { auth, restore } = poison();
    try {
      const res = await handleAuthRoute(
        new Request(SITE + "/api/auth/sign-out", {
          method: "POST",
          headers: { "content-type": "application/json", origin: SITE },
          body: "{}",
        }),
        env,
      );
      assert.equal(res.status, 503);
      assert.equal((await res.json()).error, "auth_timeout");
      assert.notEqual(getAuth(env, SITE), auth);
    } finally {
      restore();
    }
    const again = await handleWellKnown(
      new Request(SITE + "/.well-known/oauth-authorization-server/api/auth"),
      env,
      "oauth-authorization-server",
    );
    assert.equal(again.status, 200);
  });

  test("discovery documents point at our own server", async () => {
    const as = await handleWellKnown(
      new Request(SITE + "/.well-known/oauth-authorization-server/api/auth"),
      env,
      "oauth-authorization-server",
    );
    assert.equal(as.status, 200);
    const m = await as.json();
    assert.equal(m.issuer, SITE + "/api/auth");
    assert.equal(m.authorization_endpoint, SITE + "/api/auth/oauth2/authorize");
    assert.equal(m.token_endpoint, SITE + "/api/auth/oauth2/token");
    assert.equal(m.registration_endpoint, SITE + "/api/auth/oauth2/register");
    assert.ok(m.code_challenge_methods_supported.includes("S256"));
    const res = await handleMcp(
      new Request(SITE + "/mcp/.well-known/oauth-protected-resource"),
      env,
    );
    assert.deepEqual((await res.json()).authorization_servers, [
      SITE + "/api/auth",
    ]);
  });
});

describe("ATTACK: flooding dynamic client registration", () => {
  const register = (ip) =>
    handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/register", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(ip ? { "cf-connecting-ip": ip } : {}),
        },
        body: JSON.stringify({
          client_name: "Flood bot",
          redirect_uris: ["http://127.0.0.1:9/callback"],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code"],
          response_types: ["code"],
        }),
      }),
      env,
    );

  test("one address spamming /oauth2/register gets throttled; a different address is unaffected", async () => {
    const mine = "203.0.113.50";
    const statuses = [];
    for (let i = 0; i < 15; i++) statuses.push((await register(mine)).status);
    assert.ok(
      statuses.includes(429),
      `expected a 429 among ${JSON.stringify(statuses)}`,
    );
    const firstThrottled = statuses.indexOf(429);
    assert.ok(
      firstThrottled <= 10,
      `limit should bite by the 11th attempt, bit at #${firstThrottled + 1}`,
    );

    const other = await register("203.0.113.99");
    assert.equal(
      other.status,
      201,
      "a different address must not be caught by someone else's flood",
    );
  });
});

describe("Google's tokens are not left lying around in plain text", () => {
  test("a stolen database dump cannot read the learner's Google access token, but our own server still can", async () => {
    const { symmetricEncrypt } = await import("better-auth/crypto");
    const who = await learner("priya@example.com");
    const ctx = await getAuth(env, SITE).$context;
    const real = "ya29.a0-sample-google-access-token-do-not-leak-me";
    // Exactly what Better Auth itself does on the way in (server/betterAuth.ts sets account.encryptOAuthTokens).
    const stored = await symmetricEncrypt({
      key: ctx.secretConfig,
      data: real,
    });
    d1.sqlite
      .prepare(
        "UPDATE account SET accessToken = ?, accessTokenExpiresAt = ? WHERE userId = ? AND providerId = 'google'",
      )
      .run(stored, new Date(Date.now() + 3600_000).toISOString(), who.id);
    const acc = one(
      "SELECT id, accessToken FROM account WHERE userId = ? AND providerId = 'google'",
      who.id,
    );

    // Attack: read the row the way a leaked backup or a stray SELECT would.
    assert.notEqual(
      acc.accessToken,
      real,
      "the raw database column must not hold the plain token",
    );
    assert.ok(
      !acc.accessToken.includes("ya29"),
      "no recognisable fragment of the token leaks into storage",
    );

    // Our own server, which holds BETTER_AUTH_SECRET, still gets the real token back when it legitimately needs it.
    const got = await getAuth(env, SITE).api.getAccessToken({
      body: { accountId: acc.id, userId: who.id },
    });
    assert.equal(got.accessToken, real);
  });
});

describe("the migration keeps the learners that already exist", () => {
  test("an old learner row (before 0004) keeps its id, gets a name, and is verified", () => {
    const fresh = createD1();
    for (const f of [
      "0001_schema.sql",
      "0002_payments.sql",
      "0003_country_prices.sql",
      "0005_course_duration.sql",
    ])
      fresh.sqlite.exec(mig(f));
    fresh.sqlite.exec(
      "INSERT INTO users (id, email) VALUES ('22222222-2222-4222-8222-222222222222', 'old@example.com');" +
        "INSERT INTO courses (id, title) VALUES ('c', 'C');" +
        "INSERT INTO enrollments (user_id, course_id) VALUES ('22222222-2222-4222-8222-222222222222', 'c');",
    );
    fresh.sqlite.exec(mig("0004_better_auth.sql"));
    const u = fresh.sqlite.prepare("SELECT * FROM users").get();
    assert.equal(u.id, "22222222-2222-4222-8222-222222222222");
    assert.equal(u.name, "old");
    assert.equal(u.email_verified, 1);
    assert.equal(
      fresh.sqlite.prepare("SELECT COUNT(*) n FROM enrollments").get().n,
      1,
    );
  });
});

describe("login page button: Open test account (a learner who owns every course)", () => {
  const fresh = (flag) => {
    const db = createD1();
    for (const f of readdirSync(new URL("../../migrations/", import.meta.url))
      .filter((n) => n.endsWith(".sql"))
      .sort())
      db.sqlite.exec(mig(f));
    db.sqlite.exec(
      `INSERT INTO courses (id, title, description, published, price_cents, currency) VALUES
         ('free-one', 'Free one', 'x', 1, 0, 'inr'),
         ('paid-one', 'Paid one', 'x', 1, 250000, 'inr'),
         ('hidden-one', 'Hidden one', 'x', 0, 250000, 'inr');
       INSERT INTO lessons (course_id, number, title, header, steps, files) VALUES
         ('paid-one', 0, 'L0', 'h', '["a"]', '{}'), ('paid-one', 2, 'L2', 'h', '["a"]', '{}');`,
    );
    const e = {
      DB: db,
      BETTER_AUTH_SECRET: SECRET,
      GOOGLE_CLIENT_ID: "x",
      GOOGLE_CLIENT_SECRET: "y",
      ADMIN_EMAILS: "boss@example.com",
    };
    if (flag !== undefined) e.TEST_LOGIN_ENABLED = flag;
    return { db, e };
  };
  const hit = (e, method) =>
    handleAuthRoute(
      new Request(SITE + "/api/auth/test-login", {
        method,
        headers: { origin: SITE },
      }),
      e,
    );
  const status = async (e, cookie) =>
    (
      await handleAccount(
        new Request(SITE + "/api/account", {
          method: "POST",
          headers: { "content-type": "application/json", cookie },
          body: JSON.stringify({ action: "status" }),
        }),
        e,
      )
    ).json();
  const cookieOf = (res) =>
    res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");

  test("OFF by default: the addresses do not exist, so the button cannot show and nobody can call them", async () => {
    for (const flag of [undefined, "", "false", "TRUE", "1"]) {
      const { e } = fresh(flag);
      assert.equal(
        (await hit(e, "GET")).status,
        404,
        `GET with flag ${JSON.stringify(flag)}`,
      );
      const post = await hit(e, "POST");
      assert.equal(post.status, 404, `POST with flag ${JSON.stringify(flag)}`);
      assert.equal(
        post.headers.getSetCookie().length,
        0,
        "no session cookie is ever set when it is off",
      );
    }
  });

  test("ON: the status address says so, and a POST signs in with a real session cookie", async () => {
    const { e } = fresh("true");
    const on = await hit(e, "GET");
    assert.equal(on.status, 200);
    assert.deepEqual(await on.json(), { enabled: true });
    const res = await hit(e, "POST");
    assert.equal(res.status, 200);
    const cookie = cookieOf(res);
    assert.match(cookie, /session_token=/);
    const s = await status(e, cookie);
    assert.equal(
      s.isAdmin,
      false,
      "the test account is a learner, not an admin",
    );
  });

  test("the test account owns every course, even unpublished ones, with open-ended access", async () => {
    const { e, db } = fresh("true");
    const s = await status(e, cookieOf(await hit(e, "POST")));
    const byId = Object.fromEntries(s.courses.map((c) => [c.id, c]));
    for (const id of ["free-one", "paid-one", "hidden-one"])
      assert.equal(byId[id]?.enrolled, true, id + " is enrolled");
    assert.equal(
      byId["paid-one"].lessons.length,
      2,
      "paid lessons beyond the free trial are open",
    );
    assert.equal(byId["paid-one"].expiresAt, null);
    assert.equal(
      db.sqlite
        .prepare("SELECT COUNT(*) n FROM enrollments WHERE source = 'manual'")
        .get().n,
      3,
    );
  });

  test("clicking again is safe, reuses the same account, and picks up courses added later or switched off", async () => {
    const { e, db } = fresh("true");
    await hit(e, "POST");
    db.sqlite.exec(
      "INSERT INTO courses (id, title, description, published) VALUES ('later', 'Added later', 'x', 1)",
    );
    db.sqlite.exec(
      "UPDATE enrollments SET status = 'revoked', expires_at = '2020-01-01T00:00:00.000Z' WHERE course_id = 'paid-one'",
    );
    const s = await status(e, cookieOf(await hit(e, "POST")));
    assert.equal(
      db.sqlite
        .prepare(
          "SELECT COUNT(*) n FROM users WHERE email = 'test-learner@course-of-ai.test'",
        )
        .get().n,
      1,
    );
    assert.equal(
      db.sqlite.prepare("SELECT COUNT(*) n FROM enrollments").get().n,
      4,
    );
    for (const c of s.courses)
      assert.equal(c.enrolled, true, c.id + " is enrolled again");
  });

  test("the test account can never start a payment: the server refuses (409) and no order or Razorpay call happens", async () => {
    const { e, db } = fresh("true");
    e.RAZORPAY_KEY_ID = "rzp_test_dummy";
    e.RAZORPAY_KEY_SECRET = "dummy-secret";
    const realFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, ...rest) => {
      calls.push(String(url));
      return realFetch(url, ...rest);
    };
    try {
      const cookie = cookieOf(await hit(e, "POST"));
      // paid-one: "you already have it" (409). hidden-one is not for sale at all (404). Either way, no payment.
      for (const [course, want] of [
        ["paid-one", 409],
        ["hidden-one", 404],
      ]) {
        const res = await handleAccount(
          new Request(SITE + "/api/account", {
            method: "POST",
            headers: { "content-type": "application/json", cookie },
            body: JSON.stringify({ action: "create_order", course }),
          }),
          e,
        );
        assert.equal(res.status, want, course + " answered " + res.status);
        if (want === 409)
          assert.match((await res.json()).error, /already have this course/i);
      }
      assert.equal(
        db.sqlite.prepare("SELECT COUNT(*) n FROM orders").get().n,
        0,
        "no order row was created",
      );
      assert.deepEqual(
        calls.filter((u) => /razorpay/i.test(u)),
        [],
        "Razorpay was never contacted",
      );
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  test("a foreign website cannot trigger the sign-in for someone else's browser", async () => {
    const { e } = fresh("true");
    const res = await handleAuthRoute(
      new Request(SITE + "/api/auth/test-login", {
        method: "POST",
        headers: { origin: "https://evil.test" },
      }),
      e,
    );
    assert.ok(res.status >= 400, "status " + res.status);
    assert.equal(res.headers.getSetCookie().length, 0);
  });

  test("the test account is never an admin, and it does not touch other learners", async () => {
    const { e, db } = fresh("true");
    const now = new Date().toISOString();
    db.sqlite
      .prepare(
        "INSERT INTO users (id, email, name, email_verified, created_at, updated_at) VALUES (?,?,?,?,?,?)",
      )
      .run(
        "33333333-3333-4333-8333-333333333333",
        "real@example.com",
        "real",
        1,
        now,
        now,
      );
    await hit(e, "POST");
    assert.equal(
      db.sqlite
        .prepare(
          "SELECT COUNT(*) n FROM enrollments WHERE user_id = '33333333-3333-4333-8333-333333333333'",
        )
        .get().n,
      0,
    );
  });
});
