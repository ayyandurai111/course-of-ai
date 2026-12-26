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

    // The database is wiped (or the learner deleted) while the app still holds its token. The app must be told the token
    // is invalid, not just "sign in required", so it throws the token away and signs in again.
    const noToken = await rpc(null);
    assert.equal(noToken.status, 401);
    assert.ok(
      !/invalid_token/.test(noToken.headers.get("www-authenticate")),
      "no token sent: not 'invalid'",
    );
    const stale = await rpc(tokens.access_token);
    assert.equal(stale.status, 200, "still valid before the wipe");
    env.DB.sqlite.prepare("DELETE FROM users").run();
    const afterWipe = await rpc(tokens.access_token);
    assert.equal(
      afterWipe.status,
      401,
      "a token of a deleted learner is refused",
    );
    assert.match(
      afterWipe.headers.get("www-authenticate"),
      /error="invalid_token"/,
    );
    assert.match(
      afterWipe.headers.get("www-authenticate"),
      /resource_metadata=/,
    );
    const garbage = await rpc("not.a.token");
    assert.match(
      garbage.headers.get("www-authenticate"),
      /error="invalid_token"/,
    );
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

  // Production: "This promise was created by a request that has since ended" broke Google sign-in, because one
  // Better Auth object was shared between requests. Every request must get its own.
  test("no Better Auth object is shared between requests", () => {
    assert.notEqual(getAuth(env, SITE), getAuth(env, SITE));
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

describe("AI apps: one MCP address per category (RFC 8707 resource)", () => {
  const b64u = (b) => Buffer.from(b).toString("base64url");
  const redirectUri = "http://127.0.0.1:33419/callback";

  // The whole sign-in of an AI app, asking for a token for ONE address.
  async function tokenFor(resource, who) {
    const reg = await handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_name: "Category app",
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
    const verifier = b64u(randomBytes(32));
    const authorize = new URL(SITE + "/api/auth/oauth2/authorize");
    for (const [k, v] of Object.entries({
      client_id: client.client_id,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid offline_access",
      state: "s",
      code_challenge: b64u(createHash("sha256").update(verifier).digest()),
      code_challenge_method: "S256",
      resource,
    }))
      authorize.searchParams.set(k, v);
    const toConsent = await handleAuthRoute(
      new Request(authorize, { headers: { cookie: who.cookie } }),
      env,
    );
    assert.equal(toConsent.status, 302, await toConsent.clone().text());
    const consentUrl = new URL(toConsent.headers.get("location"), SITE);
    const allow = await handleAuthRoute(
      new Request(SITE + "/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: who.cookie,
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
    const code = new URL((await allow.json()).url).searchParams.get("code");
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
          resource,
        }),
      }),
      env,
    );
    assert.equal(tokenRes.status, 200, await tokenRes.clone().text());
    return (await tokenRes.json()).access_token;
  }

  const rpcAt = (path, token) =>
    handleMcp(
      new Request(SITE + path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        }),
      }),
      env,
    );

  test("a token for /developer/mcp opens /developer/mcp, and is refused at the old /mcp", async () => {
    const zed = await learner("zed@example.com");
    const token = await tokenFor(SITE + "/developer/mcp", zed);
    assert.equal((await rpcAt("/developer/mcp", token)).status, 200);
    assert.equal((await rpcAt("/developer/mcp/x", token)).status, 200);
    assert.equal(
      (await rpcAt("/mcp", token)).status,
      401,
      "its audience is /developer/mcp, not /mcp",
    );
  });

  test("a token for the old /mcp address keeps working there and is refused at /developer/mcp", async () => {
    const amy = await learner("amy@example.com");
    const token = await tokenFor(SITE + "/mcp", amy);
    assert.equal((await rpcAt("/mcp", token)).status, 200);
    assert.equal((await rpcAt("/developer/mcp", token)).status, 401);
  });

  test("an app cannot ask for a token for an address that is not one of ours", async () => {
    const kim = await learner("kim@example.com");
    await assert.rejects(() => tokenFor(SITE + "/marketing/mcp", kim));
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

describe("no test-account login exists", () => {
  // The shared "Open test account" login was removed: it handed every paid course out for free.
  // Whatever the old switch is set to, Google is the only way in.
  const mkEnv = (extra = {}) => {
    const db = createD1();
    for (const f of readdirSync(new URL("../../migrations/", import.meta.url))
      .filter((n) => n.endsWith(".sql"))
      .sort())
      db.sqlite.exec(mig(f));
    return {
      db,
      e: {
        DB: db,
        BETTER_AUTH_SECRET: SECRET,
        GOOGLE_CLIENT_ID: "x",
        GOOGLE_CLIENT_SECRET: "y",
        ADMIN_EMAILS: "boss@example.com",
        ...extra,
      },
    };
  };

  test("/api/auth/test-login answers 404 (GET and POST), sets no cookie and creates no user, even with the old flag on", async () => {
    for (const flag of [undefined, "true"]) {
      const { e, db } = mkEnv(flag ? { TEST_LOGIN_ENABLED: flag } : {});
      for (const method of ["GET", "POST"]) {
        const res = await handleAuthRoute(
          new Request(SITE + "/api/auth/test-login", {
            method,
            headers: { origin: SITE },
          }),
          e,
        );
        assert.equal(res.status, 404, `${method} flag=${flag}`);
        assert.equal(res.headers.getSetCookie().length, 0);
      }
      assert.equal(
        db.sqlite.prepare("SELECT COUNT(*) n FROM users").get().n,
        0,
        "no account was created",
      );
    }
  });

  test("no test-login code, flag, button or account address is left in the source", () => {
    const root = new URL("../../", import.meta.url);
    const stale =
      /test-login|testLogin|TEST_LOGIN_ENABLED|test-learner@|Open test account/;
    const walk = (dir) =>
      readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((d) =>
        d.isDirectory()
          ? d.name === "node_modules" || d.name === "dist"
            ? []
            : walk(`${dir}${d.name}/`)
          : [`${dir}${d.name}`],
      );
    const hits = [
      ...walk("server/"),
      ...walk("functions/"),
      ...walk("apps/web/src/"),
      "wrangler.toml",
      ".env.example",
    ].filter((f) => stale.test(readFileSync(new URL(f, root), "utf8")));
    assert.deepEqual(hits, []);
  });
});

describe("ATTACK: a website session token must never open /mcp", () => {
  const rpc = (token) =>
    handleMcp(
      new Request(SITE + "/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        }),
      }),
      env,
    );
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");

  test("the website does not hand a JWT to the page (no set-auth-jwt header on /get-session)", async () => {
    const zed = await learner("zed@example.com");
    const res = await handleAuthRoute(
      new Request(SITE + "/api/auth/get-session", {
        headers: { cookie: zed.cookie },
      }),
      env,
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("set-auth-jwt"), null);
  });

  test("a JWT minted for a signed-in website session is refused at /mcp", async () => {
    const yan = await learner("yan@example.com");
    const res = await handleAuthRoute(
      new Request(SITE + "/api/auth/token", {
        headers: { cookie: yan.cookie },
      }),
      env,
    );
    assert.equal(res.status, 200, await res.clone().text());
    const { token } = await res.json();
    assert.match(token, /^[\w-]+\.[\w-]+\.[\w-]+$/);
    assert.equal((await rpc(token)).status, 401);
  });

  test("even a token signed by OUR key with the exact issuer and audience of /mcp is refused unless it is a real OAuth access token", async () => {
    // Simulates a library upgrade (or a mistake) that makes a website token carry the /mcp issuer and audience:
    // the token type (at+jwt) and the client_id still keep it out.
    const xan = await learner("xan@example.com");
    const { token } = await getAuth(env, SITE).api.signJWT({
      body: {
        payload: { sub: xan.id, iss: SITE + "/api/auth", aud: SITE + "/mcp" },
      },
    });
    assert.equal((await rpc(token)).status, 401);
  });

  test("alg:none and HS256 tokens with the right claims are refused", async () => {
    const wil = await learner("wil@example.com");
    const claims = {
      sub: wil.id,
      iss: SITE + "/api/auth",
      aud: SITE + "/mcp",
      client_id: "x",
      exp: Math.floor(Date.now() / 1000) + 600,
    };
    const none = b64({ alg: "none", typ: "at+jwt" }) + "." + b64(claims) + ".";
    assert.equal((await rpc(none)).status, 401);
    const { createHmac } = await import("node:crypto");
    const head = b64({ alg: "HS256", typ: "at+jwt" }) + "." + b64(claims);
    const sig = createHmac("sha256", SECRET).update(head).digest("base64url");
    assert.equal((await rpc(head + "." + sig)).status, 401);
  });
});
