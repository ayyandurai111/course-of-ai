// Stand-in for the Better Auth browser client in the website tests (it replaces both
// "better-auth/react" and "@better-auth/oauth-provider/client"). The real client talks to Google through our
// server; this one signs in as a test learner on the test server and keeps the session where the website code
// (and the tests) can see it: localStorage "fake-session", plus a "fake_session" cookie the test server reads.
import { useEffect, useState } from "react";

const KEY = "fake-session";
const listeners = new Set();
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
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
  // The site asks /api/session again when the tab is looked at: the real Google sign-in reloads the page instead.
  document.dispatchEvent(new Event("visibilitychange"));
};
// A session that was put there before the page loaded (the responsive test does this) must reach the server too.
{
  const s = read();
  if (s)
    document.cookie = `fake_session=${s.access_token}; path=/; SameSite=Lax`;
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
        // A test can keep the "who is signed in?" question unanswered (localStorage "hold-session") to look at the skeleton.
        if (!localStorage.getItem("hold-session")) setPending(false);
        return () => listeners.delete(f);
      }, []);
      return { data: toSession(s), isPending: pending };
    },
    signIn: {
      async social({ provider, callbackURL }) {
        window.__oauthRequest = {
          provider,
          redirectTo: window.location.origin + callbackURL,
        };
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
        const back = new URLSearchParams(window.location.search).get(
          "redirect_uri",
        );
        window.location.assign(
          `${back}?oauth=${body.accept ? "allowed" : "denied"}`,
        );
        return { data: {}, error: null };
      }
      return { data: null, error: { message: "not in tests" } };
    },
  };
}
