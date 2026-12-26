// Who is asking? Sign-in is our own Google OAuth (Better Auth, see betterAuth.ts); the website's session cookie is
// checked against D1 by session.ts. This file turns a credential into
// an AuthUser and applies our rules on top: throttling, and who counts as an admin.
//
// Two doors, and each accepts ONE kind of credential:
//   "site"  the website's API (/api/account): the signed session cookie set after "Continue with Google".
//   "mcp"   the AI apps' door (/mcp): an OAuth access token (a JWT we signed) that an app got after the learner
//           clicked "Allow". Such a token can never open the account API (admin actions, checkout, prices):
//           the site door ignores bearer tokens, and the mcp door ignores cookies.
import { getEnv } from "./env.ts";
import { personFromAccessToken } from "./betterAuth.ts";
import { personFromSession } from "./session.ts";
import { clientIp } from "./http.ts";
import { isAdminEmail } from "./order.ts";
import { isLimited, record } from "./ratelimit.ts";

export type AuthUser = {
  id: string;
  email?: string;
  /** True once the person has proved they own the address (Google always does). */
  emailConfirmed: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
  /** How the person signed in. Google is the only way in, so in practice this is ["google"]. */
  providers: string[];
};

export type Door = "site" | "mcp";

export const bearerToken = (req: Request): string => {
  const auth = req.headers.get("authorization") ?? "";
  const token = /^bearer /i.test(auth) ? auth.slice(7).trim() : "";
  return token.length > 4096 ? "" : token;
};

// Thrown when one address has sent too many tokens that were refused. The entry points answer 429.
export class AuthThrottled extends Error {
  constructor() {
    super("Too many failed sign-ins from this address.");
  }
}
// An address that keeps sending logins or tokens we refuse (forged, expired, revoked) is a script, so after this many
// in a minute we stop checking. Requests with NO token are not counted: AI apps send one first to find out where to sign in.
const BAD_TOKENS_PER_MINUTE = 60;

// One call for both entry points: credential in, learner out (or null).
export async function authenticate(
  req: Request,
  opts: { door: Door },
): Promise<AuthUser | null> {
  const env = getEnv();
  // Something was presented (a login cookie, or a token). Requests with NOTHING are not counted as failures.
  const presented =
    Boolean(bearerToken(req)) ||
    /session_token=/.test(req.headers.get("cookie") ?? "");
  const ip = clientIp(req);
  const strikeKey = `badtoken:${ip}`;
  if (presented && ip && isLimited(strikeKey, BAD_TOKENS_PER_MINUTE))
    throw new AuthThrottled();
  const token = bearerToken(req);
  const person =
    opts.door === "site"
      ? await personFromSession(req, env)
      : token
        ? await personFromAccessToken(req, env, token)
        : null;
  if (!person) {
    if (presented && ip) record(strikeKey);
    return null;
  }
  return {
    id: person.id.toLowerCase(),
    email: person.email,
    emailConfirmed: person.emailVerified,
    createdAt: person.createdAt,
    lastSignInAt: person.lastSignInAt,
    providers: person.providers,
  };
}

// The one rule for "is this person an admin": the address is in ADMIN_EMAILS, Google confirmed it, and the
// person signed in with Google.
export const isAdminUser = (
  user: AuthUser,
  adminEmails: string | undefined,
): boolean =>
  user.emailConfirmed &&
  user.providers.includes("google") &&
  isAdminEmail(user.email, adminEmails);
