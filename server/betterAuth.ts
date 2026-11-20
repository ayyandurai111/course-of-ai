// Sign-in is our own: Google OAuth through Better Auth (https://better-auth.com), stored in our own D1 database.
// No Supabase, no third-party sign-in server.
//
// Two doors, two kinds of credential:
//   - The website: Better Auth sets a signed, HttpOnly session cookie after "Continue with Google".
//   - AI apps (Claude, Cursor...): our own OAuth 2.1 server (the Better Auth "mcp" plugin) hands them a signed
//     JWT access token after the learner clicks Allow. It is checked here against our own public keys (JWKS).
//
// This file is the ONLY place that knows about Better Auth. The rest of the server uses server/auth.ts.
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { createLocalJWKSet, jwtVerify } from "jose";
import { D1Dialect } from "kysely-d1";
import type { Env } from "./env.ts";
import { clientIp, jsonResponse } from "./http.ts";
import { tooMany } from "./ratelimit.ts";

export const AUTH_BASE_PATH = "/api/auth";
export const MCP_PATH = "/mcp";
/** How long an OAuth access token for an AI app lives (seconds). */
export const ACCESS_TOKEN_SECONDS = 30 * 60;
/** The page on the website that asks "Allow this app?". Better Auth sends the browser there. */
export const CONSENT_PATH = "/oauth/consent";
/** The page that shows "Continue with Google" to an AI app that is asking to connect. Better Auth sends signed-out AI apps there. */
export const LOGIN_PATH = "/oauth/login";

/** What the rest of the server learns about the person behind a credential. */
export type VerifiedPerson = {
  id: string;
  email: string;
  emailVerified: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
  /** How the person signed in. Google is the only way in our configuration, so this is ["google"]. */
  providers: string[];
};

export function createAuth(env: Env, origin: string) {
  const secure = origin.startsWith("https://");
  return betterAuth({
    baseURL: origin,
    basePath: AUTH_BASE_PATH,
    secret: env.BETTER_AUTH_SECRET,
    database: { dialect: new D1Dialect({ database: env.DB }), type: "sqlite" },
    trustedOrigins: [origin],
    // Better Auth's own throttle (sign-in, the Google callback, and the OAuth server AI apps use: register,
    // authorize, token) defaults its `enabled` flag to `NODE_ENV === "production"`. Cloudflare Pages Functions
    // never set NODE_ENV (wrangler.toml has no such var), so that check reads "" === "production" and the
    // built-in limiter is silently off in the real, deployed site. Turning it on by name, instead of by
    // environment, closes that gap. Per-isolate memory counting (the only storage available without
    // `secondaryStorage`) still resets on a cold start, same caveat as our own `server/ratelimit.ts`.
    rateLimit: { enabled: true, window: 60, max: 60 },
    advanced: {
      // New learners get a UUID, like the learners who already exist.
      database: { generateId: "uuid" },
      useSecureCookies: secure,
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
    // Our existing `users` table IS the Better Auth user table (migration 0004 adds the missing columns), so
    // every enrollment, payment and progress row keeps pointing at the same learner.
    user: {
      modelName: "users",
      fields: { emailVerified: "email_verified", createdAt: "created_at", updatedAt: "updated_at" },
    },
    account: {
      // The first Google sign-in of a learner who already exists (same email) joins that learner.
      accountLinking: { enabled: true, trustedProviders: ["google"] },
      // Google's access/refresh/id tokens sit in the `account` table. We never use them after sign-in (we only
      // read the learner's email and name), but encrypt them at rest anyway: if the database is ever read some
      // other way (a bug, a leaked backup, a misconfigured export), a learner's Google credential should not be
      // sitting there in plain text. Encrypted with BETTER_AUTH_SECRET; existing plaintext rows still decrypt fine.
      encryptOAuthTokens: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      // Cookie caching would let a signed-out person stay signed in for a few minutes. We want sign-out at once.
      cookieCache: { enabled: false },
    },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        // Always show Google's account picker, so a shared computer never signs in silently as someone else.
        prompt: "select_account",
        // Learners that existed before Google sign-in (their row was made from the email, with no picture) get their
        // Google name and profile picture saved at the next sign-in. Without this, only brand-new learners got them,
        // and the header showed a letter instead of the Google photo.
        overrideUserInfoOnSignIn: true,
      },
    },
    databaseHooks: {
      session: {
        create: {
          // The admin panel shows "last sign-in", so remember it on the learner.
          after: async (session) => {
            await env.DB.prepare("UPDATE users SET last_sign_in_at = ? WHERE id = ?")
              .bind(new Date().toISOString(), session.userId)
              .run();
          },
        },
      },
    },
    plugins: [
      // The jwt plugin also lets a signed-in website session mint a JWT (GET /api/auth/token, and a `set-auth-jwt`
      // header on every /get-session answer). Such a token must NEVER work at /mcp. Three walls keep it out:
      //   1. the header is switched off (the website does not use it);
      //   2. its audience is pinned to an address that is not /mcp (before, it relied on the library default,
      //      which could change in an upgrade). The issuer is NOT pinned here: Better Auth signs the real OAuth
      //      access tokens with this same issuer, so it must stay the library default (.../api/auth).
      //   3. personFromAccessToken below demands the `at+jwt` token type and a client_id, which only the
      //      OAuth server's access tokens carry.
      jwt({ disableSettingJwtHeader: true, jwt: { audience: `${origin}${AUTH_BASE_PATH}/site-session` } }),
      mcp({
        loginPage: LOGIN_PATH,
        consentPage: CONSENT_PATH,
        resource: `${origin}${MCP_PATH}`,
        // AI apps register themselves (RFC 7591), which is how Claude Code and Cursor connect.
        // The learner still has to click Allow on our consent page for every app.
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
        scopes: ["openid", "profile", "email", "offline_access"],
        // A JWT access token cannot be recalled, so keep it short: a revoked grant stops working within half an hour
        // (the enrollment is checked on every call anyway). Apps renew it silently with their refresh token.
        accessTokenExpiresIn: ACCESS_TOKEN_SECONDS,
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

// One Better Auth object per site address and database, kept for the life of the isolate.
const cache = new WeakMap<object, Map<string, Auth>>();

export function getAuth(env: Env, origin: string): Auth {
  let byOrigin = cache.get(env.DB as unknown as object);
  if (!byOrigin) cache.set(env.DB as unknown as object, (byOrigin = new Map()));
  let auth = byOrigin.get(origin);
  if (!auth) byOrigin.set(origin, (auth = createAuth(env, origin)));
  return auth;
}

/** Throw away a Better Auth object that stopped answering, so the next request builds a fresh one. */
function dropAuth(env: Env, origin: string, auth: Auth) {
  const byOrigin = cache.get(env.DB as unknown as object);
  if (byOrigin?.get(origin) === auth) byOrigin.delete(origin);
}

// Cloudflare Workers quirk: a promise made while handling a request is tied to that request. If the browser
// cancels the request (closes the tab, navigates away, aborts a fetch), that promise can stay "pending" forever.
// Better Auth keeps some start-up promises on the cached auth object, so one cancelled request can leave EVERY
// later /get-session on that isolate waiting with no answer (the 524 after ~2 minutes you saw).
// Fix: never wait forever. If Better Auth does not answer in time, drop it, build a fresh one, and try again.
export const HANG = Symbol("hang");
//
// Newer Cloudflare runtimes (the `handle_cross_request_promise_resolution` flag, on by default for recent
// compatibility dates) no longer let such a promise hang: awaiting it from another request THROWS
// "This promise was created by a request that has since ended". That throw used to escape the Worker as
// Cloudflare error 1101 on /api/auth/oauth2/authorize and on /.well-known/oauth-authorization-server. It is the
// same problem as a hang, so it gets the same answer: drop the cached object, build a fresh one, try again.
export const isStalePromiseError = (e: unknown): boolean =>
  /promise was created by a request that has since ended/i.test(e instanceof Error ? e.message : String(e));

export async function raceHang<T>(promise: Promise<T>, ms: number): Promise<T | typeof HANG> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof HANG>((resolve) => {
    timer = setTimeout(() => resolve(HANG), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } catch (e) {
    if (isStalePromiseError(e)) return HANG;
    throw e;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    promise.catch(() => {}); // a late failure of the losing promise must not become an unhandled rejection
  }
}

// Better Auth finishes its own start-up lazily, on the first request. Pin that start-up to waitUntil, which keeps
// running even if the browser cancels the request, so the start-up promise can always finish.
const anchored = new WeakSet<object>();
function anchorInit(auth: Auth, ctx?: { waitUntil(p: Promise<unknown>): void }) {
  if (!ctx || anchored.has(auth)) return;
  anchored.add(auth);
  const ready = (auth as unknown as { $context?: Promise<unknown> }).$context;
  if (ready) ctx.waitUntil(raceHang(ready, 10_000).then(() => undefined, () => undefined));
}

type Waiter = { waitUntil(p: Promise<unknown>): void };
const HANDLER_MS = 15_000;
// /get-session runs on every page load and the page gives up waiting after 10 s (see App.tsx). So it gets short
// attempts (4 s, then 5 s on a fresh object = 9 s at most) and the page always hears back before it gives up.
// A healthy answer takes well under a second, so a short wait costs nothing; every other path keeps 15 s.
const SESSION_FIRST_MS = 4_000;
const SESSION_RETRY_MS = 5_000;
const isGetSession = (req: Request) => new URL(req.url).pathname === `${AUTH_BASE_PATH}/get-session`;

const originOf = (req: Request) => new URL(req.url).origin;
/** The address of our OAuth server. It is also the `iss` of every token we sign. */
const issuerOf = (origin: string) => `${origin}${AUTH_BASE_PATH}`;

// Dynamic client registration (RFC 7591) needs no credential at all: any AI app, or any script, can call it to
// mint itself an OAuth client. That is by design (it is how Claude Code and Cursor connect themselves), but it
// is also the single most abused step in every recent MCP OAuth writeup: a script that registers thousands of
// clients bloats the table, and one registered with a deceptive name is the first move in consent phishing (the
// learner still has to click Allow, and sees the real redirect address there, but the registration itself costs
// an attacker nothing to attempt at volume). A tighter, separate limit on this one path, keyed by IP, on top of
// the general one above.
const REGISTER_PATH = `${AUTH_BASE_PATH}/oauth2/register`;
const REGISTRATIONS_PER_MINUTE = 10;

/** /api/auth/*  (sign-in, callback, sign-out, OAuth authorize / token / register, keys). */
export const handleAuthRoute = async (req: Request, env: Env, ctx?: Waiter): Promise<Response> => {
  if (req.method === "POST" && new URL(req.url).pathname === REGISTER_PATH) {
    const ip = clientIp(req);
    if (ip && tooMany(`oauth-register:${ip}`, REGISTRATIONS_PER_MINUTE)) {
      return jsonResponse({ error: "too_many_requests" }, 429);
    }
  }
  const origin = originOf(req);
  // A GET has no body, so it is safe to keep a copy and try again once if the first attempt hangs.
  const retryCopy = req.method === "GET" ? req.clone() : null;
  const auth = getAuth(env, origin);
  anchorInit(auth, ctx);
  const quick = req.method === "GET" && isGetSession(req);
  const first = await raceHang(auth.handler(req), quick ? SESSION_FIRST_MS : HANDLER_MS);
  if (first !== HANG) return first;

  dropAuth(env, origin, auth);
  console.warn("auth_hang", { path: new URL(req.url).pathname, retry: Boolean(retryCopy) });
  if (retryCopy) {
    const fresh = getAuth(env, origin);
    anchorInit(fresh, ctx);
    const second = await raceHang(fresh.handler(retryCopy), quick ? SESSION_RETRY_MS : HANDLER_MS);
    if (second !== HANG) return second;
    dropAuth(env, origin, fresh);
  }
  // Fail fast with a clear answer. The website shows "Retry" instead of a skeleton that never ends.
  return jsonResponse({ error: "auth_timeout" }, 503);
};

/**
 * /.well-known/oauth-authorization-server/api/auth and /.well-known/openid-configuration/api/auth.
 * AI apps look here (RFC 8414) to find our authorize, token and register addresses. Better Auth serves the same
 * document under /api/auth/.well-known/..., so the request is passed on to it.
 */
export async function handleWellKnown(
  req: Request,
  env: Env,
  kind: "oauth-authorization-server" | "openid-configuration",
  ctx?: Waiter,
): Promise<Response> {
  const url = new URL(req.url);
  url.pathname = `${AUTH_BASE_PATH}/.well-known/${kind}`;
  // Two tries: the cached Better Auth object first, then (if it hangs or is stale) a fresh one.
  for (let attempt = 0; attempt < 2; attempt++) {
    const auth = getAuth(env, url.origin);
    anchorInit(auth, ctx);
    const answer = await raceHang(auth.handler(new Request(url, { method: "GET", headers: req.headers })), HANDLER_MS);
    if (answer !== HANG) return answer;
    dropAuth(env, url.origin, auth);
    console.warn("auth_hang", { where: "handleWellKnown", kind, attempt });
  }
  return jsonResponse({ error: "auth_timeout" }, 503);
}

const toPerson = (u: {
  id: string;
  email: string;
  emailVerified: boolean;
  createdAt: Date | string;
}): VerifiedPerson => ({
  id: u.id,
  email: u.email,
  emailVerified: u.emailVerified,
  createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
  lastSignInAt: null,
  providers: ["google"],
});

/** The website door: who owns the session cookie on this request? */
export async function personFromSession(req: Request, env: Env, ctx?: Waiter): Promise<VerifiedPerson | null> {
  // A cookie rides along with every request the browser makes, even ones another website triggers. A request
  // that says it comes from some other address is therefore never treated as the learner's own.
  const from = req.headers.get("origin");
  if (from && from !== originOf(req)) return null;
  const origin = originOf(req);
  const auth = getAuth(env, origin);
  anchorInit(auth, ctx);
  let found = await raceHang(auth.api.getSession({ headers: req.headers }), 4_000);
  if (found === HANG) {
    dropAuth(env, origin, auth);
    const fresh = getAuth(env, origin);
    anchorInit(fresh, ctx);
    found = await raceHang(fresh.api.getSession({ headers: req.headers }), 6_000);
    console.warn("auth_hang", { where: "personFromSession", recovered: found !== HANG });
    if (found === HANG) {
      dropAuth(env, origin, fresh);
      return null;
    }
  }
  return found?.user ? toPerson(found.user) : null;
}

/** The /mcp door: who was this OAuth access token issued to? Checks signature, issuer, audience and expiry. */
export async function personFromAccessToken(
  req: Request,
  env: Env,
  token: string,
): Promise<VerifiedPerson | null> {
  const origin = originOf(req);
  let auth = getAuth(env, origin);
  try {
    let jwks;
    try {
      jwks = await auth.api.getJwks();
    } catch (e) {
      if (!isStalePromiseError(e)) throw e;
      // The cached Better Auth object belongs to a request that has ended: build a fresh one, once.
      dropAuth(env, origin, auth);
      auth = getAuth(env, origin);
      jwks = await auth.api.getJwks();
    }
    const keys = createLocalJWKSet(jwks);
    const { payload } = await jwtVerify(token, keys, {
      issuer: issuerOf(origin),
      audience: `${origin}${MCP_PATH}`,
      // Only asymmetric signatures (never "none" or a shared-secret HS*), and only the OAuth server's access-token
      // type. A JWT minted for a website session has neither the type nor a client_id.
      algorithms: ["EdDSA", "ES256", "RS256"],
      typ: "at+jwt",
    });
    const id = typeof payload.sub === "string" ? payload.sub : "";
    if (!id) return null;
    if (typeof payload.client_id !== "string" || !payload.client_id) return null;
    const row = await env.DB.prepare(
      "SELECT id, email, email_verified AS emailVerified, created_at AS createdAt FROM users WHERE id = ?",
    )
      .bind(id)
      .first<{ id: string; email: string; emailVerified: number; createdAt: string }>();
    if (!row) return null;
    return toPerson({ ...row, emailVerified: Boolean(row.emailVerified) });
  } catch {
    return null;
  }
}
