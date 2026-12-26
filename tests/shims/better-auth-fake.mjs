// Stand-in for server/betterAuth.ts in the tests. The real one needs a real Google sign-in and real signing
// keys. This one asks a tiny fake identity server (GET <TEST_AUTH_URL>/test-auth/user) "who owns this token?",
// so the rest of the server (throttling, enrollments, admin rules, MCP tools) runs unchanged.
// The real Better Auth code is exercised in tests/backend/better-auth.test.mjs.
export const AUTH_BASE_PATH = "/api/auth";
export const MCP_PATH = "/mcp";
export const CONSENT_PATH = "/oauth/consent";
export const LOGIN_PATH = "/oauth/login";

// Tests send the token as a bearer header; the browser tests send it as the "fake_session" cookie.
const token = (req) => {
  const a = req.headers.get("authorization") ?? "";
  if (/^bearer /i.test(a)) return a.slice(7).trim();
  return (
    /(?:^|;\s*)fake_session=([^;]+)/.exec(
      req.headers.get("cookie") ?? "",
    )?.[1] ?? ""
  );
};

// An OAuth app's access token carries a `client_id` claim (the real ones do too). The website never accepts one.
function claims(t) {
  try {
    return JSON.parse(
      Buffer.from(t.split(".")[1] ?? "", "base64url").toString(),
    );
  } catch {
    return {};
  }
}

async function who(env, t) {
  if (!t) return null;
  let res;
  try {
    res = await fetch(
      `${env.TEST_AUTH_URL.replace(/\/+$/, "")}/test-auth/user`,
      {
        headers: { Authorization: `Bearer ${t}` },
      },
    );
  } catch {
    return null;
  }
  if (!res.ok) return null;
  const u = await res.json().catch(() => null);
  if (!u?.id) return null;
  const person = {
    id: u.id,
    email: u.email,
    emailVerified: Boolean(u.email_confirmed_at),
    createdAt: u.created_at ?? null,
    lastSignInAt: u.last_sign_in_at ?? null,
    oauthClient: claims(t).client_id != null,
    providers: [u.app_metadata?.provider ?? "google"],
  };
  // In real life the Google sign-in itself writes the learner into our `users` table. Do the same here.
  if (typeof env.DB?.prepare === "function") {
    await env.DB.prepare(
      "INSERT INTO users (id, email, created_at, last_sign_in_at) VALUES (?, ?, COALESCE(?, strftime('%Y-%m-%dT%H:%M:%fZ','now')), ?) " +
        "ON CONFLICT(id) DO UPDATE SET email = excluded.email, last_sign_in_at = excluded.last_sign_in_at",
    )
      .bind(
        person.id,
        person.email ?? "(no email)",
        person.createdAt,
        person.lastSignInAt,
      )
      .run();
  }
  return person;
}

// The site door: a test user whose token was issued to an OAuth app is not a website session.
export async function personFromSession(req, env) {
  const p = await who(env, token(req));
  return p && !p.oauthClient ? p : null;
}
export async function handleSession(req, env) {
  const p = await personFromSession(req, env);
  return Response.json(
    p && {
      session: { id: "fake-session-id" },
      user: {
        id: p.id,
        email: p.email,
        emailVerified: p.emailVerified,
        name: p.email.split("@")[0],
        image: null,
      },
    },
  );
}
export const personFromAccessToken = (_req, env, t) => who(env, t);
export const handleAuthRoute = async () =>
  new Response("not in tests", { status: 404 });
export const handleWellKnown = async () =>
  new Response("not in tests", { status: 404 });
export const getAuth = () => {
  throw new Error("The fake sign-in has no Better Auth object.");
};
