// Stand-in for the Better Auth browser client in the website tests (it replaces both
// "better-auth/react" and "@better-auth/oauth-provider/client"). The real client talks to Google through our
// server; this one signs in as a test learner on the test server and keeps the session where the website code
// (and the tests) can see it: localStorage "fake-session", plus a "fake_session" cookie the test server reads.
import { useEffect, useState } from "react";

const KEY = "fake-session";
const listeners = new Set();
const cookie = (name) =>
  document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.slice(name.length + 1) ?? "";
const read = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (stored) return stored;
    // A session the SERVER started (the "Open test account" button) arrives as cookies, not through this shim.
    const token = cookie("fake_session");
    const who = cookie("fake_user");
    return token && who ? { access_token: token, user: JSON.parse(decodeURIComponent(who)) } : null;
  } catch {
    return null;
  }
};
const publish = (s) => {
  if (s) {
    localStorage.setItem(KEY, JSON.stringify(s));
    document.cookie = `fake_session=${s.access_token}; path=/; SameSite=Lax`;
  } else {
    localStorage.removeItem(KEY);
    document.cookie = "fake_session=; path=/; max-age=0";
  }
  listeners.forEach((f) => f());
};
// A session that was put there before the page loaded (the responsive test does this) must reach the server too.
{
  const s = read();
  if (s) document.cookie = `fake_session=${s.access_token}; path=/; SameSite=Lax`;
}
const toSession = (s) =>
  s && {
    session: { token: s.access_token },
    user: {
      id: s.user.id,
      email: s.user.email,
      name: s.user.name ?? s.user.email.split("@")[0],
      image: null,
    },
  };

async function testLogin() {
  const email = "durai@example.com";
  const body = JSON.stringify({ email, password: "password123" });
  let r = await fetch("/auth/login", { method: "POST", body });
  if (!r.ok) r = await fetch("/auth/signup", { method: "POST", body });
  const { token, user } = await r.json();
  return { access_token: token, user: { id: user.id, email } };
}

export const oauthProviderClient = () => ({ id: "oauth-provider-client" });

export function createAuthClient() {
  return {
    useSession() {
      const [s, setS] = useState(read);
      const [pending, setPending] = useState(true);
      useEffect(() => {
        const f = () => setS(read());
        listeners.add(f);
        setPending(false);
        return () => listeners.delete(f);
      }, []);
      return { data: toSession(s), isPending: pending };
    },
    signIn: {
      async social({ provider, callbackURL }) {
        window.__oauthRequest = { provider, redirectTo: window.location.origin + callbackURL };
        if (localStorage.getItem("google-fail"))
          return { data: null, error: { message: "Sign-in was cancelled." } };
        publish(await testLogin());
        return { data: {}, error: null };
      },
    },
    async signOut() {
      publish(null);
      return { data: {}, error: null };
    },
    async $fetch(path, { method = "GET", query, body } = {}) {
      if (path === "/oauth2/public-client") {
        return query?.client_id === "nope"
          ? { data: null, error: { message: "unknown client" } }
          : { data: { client_name: "Test AI App" }, error: null };
      }
      if (path === "/oauth2/consent" && method === "POST") {
        const back = new URLSearchParams(window.location.search).get("redirect_uri");
        window.location.assign(`${back}?oauth=${body.accept ? "allowed" : "denied"}`);
        return { data: {}, error: null };
      }
      return { data: null, error: { message: "not in tests" } };
    },
  };
}
