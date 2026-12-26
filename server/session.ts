// Who is signed in on the website? Answered by us, straight from D1. Better Auth (betterAuth.ts) only creates the
// session (Google sign-in) and removes it (sign-out, "sign out that device"). This file never calls it.
//
// The cookie Better Auth sets is   <token>.<base64 HMAC-SHA256(token, BETTER_AUTH_SECRET)>   (URL-encoded).
// We check the signature first (a forged cookie never reaches the database), then look the token up in `session`.
// There is no cache: a removed session stops working on the very next request.
import type { Env } from "./env.ts";
import { jsonResponse } from "./http.ts";

// betterAuth.ts takes these from here, so the two can never disagree.
/** How long a session lives without being used (seconds). */
export const SESSION_SECONDS = 60 * 60 * 24 * 30;
/** A session in use gets its 30 days again, at most this often (seconds). */
export const SESSION_UPDATE_AGE = 60 * 60 * 24;

const COOKIE = "better-auth.session_token";

type SessionRow = {
  sessionId: string;
  expiresAt: string;
  userId: string;
  email: string;
  emailVerified: number;
  createdAt: string | null;
  name: string | null;
  image: string | null;
};

// https sites use the __Secure- name and accept ONLY that one: a browser lets no http page set such a cookie.
const cookieName = (req: Request) =>
  new URL(req.url).protocol === "https:" ? `__Secure-${COOKIE}` : COOKIE;

/** The first cookie with this name, decoded. Better Auth reads it the same way. */
function readCookie(req: Request, name: string): string | null {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1 || part.slice(0, eq).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

/** The token inside a correctly signed cookie value, or null. */
async function verifiedToken(
  value: string,
  secret: string,
): Promise<string | null> {
  const dot = value.lastIndexOf(".");
  if (dot < 1) return null;
  const token = value.slice(0, dot);
  const signature = value.slice(dot + 1);
  // A SHA-256 signature in base64 is always 43 characters and one "=".
  if (!/^[A-Za-z0-9+/]{43}=$/.test(signature)) return null;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  // crypto.subtle.verify compares in constant time.
  const ok = await crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)),
    encoder.encode(token),
  );
  return ok ? token : null;
}

/** The live session behind this request's cookie, or null. A database failure THROWS: it is not "signed out". */
async function findSession(req: Request, env: Env) {
  // A cookie rides along with every request the browser makes, even ones another website triggers. A request
  // that says it comes from some other address is therefore never treated as the learner's own.
  const from = req.headers.get("origin");
  if (from && from !== new URL(req.url).origin) return null;
  // Without the secret nothing can be checked: fail loudly instead of verifying against an empty key.
  if (!env.BETTER_AUTH_SECRET)
    throw new Error("BETTER_AUTH_SECRET is not set.");
  const value = readCookie(req, cookieName(req));
  if (!value) return null;
  const token = await verifiedToken(value, env.BETTER_AUTH_SECRET);
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT s.id AS sessionId, s.expiresAt AS expiresAt, u.id AS userId, u.email AS email,
            u.email_verified AS emailVerified, u.created_at AS createdAt, u.name AS name, u.image AS image
       FROM "session" s JOIN users u ON u.id = s.userId
      WHERE s.token = ?1`,
  )
    .bind(token)
    .first<SessionRow>();
  // `!(later > now)` also refuses a date that cannot be read (NaN).
  if (!row || !(Date.parse(row.expiresAt) > Date.now())) return null;
  return { row, value };
}

/** The website door (/api/account, /api/study-rtc): who owns the session cookie on this request? */
export async function personFromSession(req: Request, env: Env) {
  const found = await findSession(req, env);
  if (!found) return null;
  const { row } = found;
  return {
    id: row.userId,
    email: row.email,
    emailVerified: Boolean(row.emailVerified),
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
    lastSignInAt: null,
    providers: ["google"],
  };
}

/**
 * GET /api/session: what the website asks on page load. It is also the ONLY place that extends a session, because
 * the new end date in the database and the new cookie in the browser must go out together.
 */
export async function handleSession(req: Request, env: Env): Promise<Response> {
  if (req.method !== "GET") return jsonResponse({ error: "Use GET." }, 405);
  try {
    const found = await findSession(req, env);
    if (!found) return jsonResponse(null);
    const { row, value } = found;
    const extra: Record<string, string> = {};

    const now = Date.now();
    const age = SESSION_SECONDS * 1000 - (Date.parse(row.expiresAt) - now);
    if (age >= SESSION_UPDATE_AGE * 1000) {
      try {
        const updated = await env.DB.prepare(
          `UPDATE "session" SET expiresAt = ?1, updatedAt = ?2 WHERE id = ?3 RETURNING id`,
        )
          .bind(
            new Date(now + SESSION_SECONDS * 1000).toISOString(),
            new Date(now).toISOString(),
            row.sessionId,
          )
          .first();
        // Signed out between the two queries.
        if (!updated) return jsonResponse(null);
        const secure = new URL(req.url).protocol === "https:";
        extra["Set-Cookie"] =
          `${cookieName(req)}=${encodeURIComponent(value)}; Max-Age=${SESSION_SECONDS}; Path=/; HttpOnly; SameSite=Lax` +
          (secure ? "; Secure" : "");
      } catch (e) {
        // The session is still valid; it is extended on a later visit.
        console.warn("session_extend_failed", String(e));
      }
    }

    // The token is not in the answer: the page's scripts never need it.
    return jsonResponse(
      {
        session: { id: row.sessionId },
        user: {
          id: row.userId,
          email: row.email,
          emailVerified: Boolean(row.emailVerified),
          name: row.name,
          image: row.image,
        },
      },
      200,
      extra,
    );
  } catch (e) {
    console.error("session_check_failed", String(e));
    // Not the same as "signed out": the page keeps what it has and offers Retry.
    return jsonResponse({ error: "session_unavailable" }, 503);
  }
}
