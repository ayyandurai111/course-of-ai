import { useEffect, useState } from "react";
import { authClient } from "../../lib/auth";

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}

// Where Google sends the learner back to. The home page and the login page lead to the dashboard;
// every other page (checkout, /admin...) returns to itself. An AI app that is connecting (/oauth/login) is
// sent on by the server to the "Allow this app?" page, so its address is not used here.
function returnPath() {
  const { pathname, search } = window.location;
  return pathname === "/" || pathname === "/dashboard" || pathname === "/login"
    ? "/dashboard"
    : pathname + search;
}

// inline: just the button, status, errors and legal line, for placing inside another layout (the landing story's last scene).
export default function AuthForm({ inline = false }: { inline?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pressing Back from Google's page restores this page from the browser's back/forward cache with
  // busy still true, which left the button disabled forever. Reset it whenever the page is shown again.
  useEffect(() => {
    const reset = () => setBusy(false);
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) reset();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") reset();
    };
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Google sign-in is the only way for learners to log in. The browser goes to Google's own page (which shows
  // our app name), signs in there, and comes back to /api/auth/callback/google on this same site.
  async function signIn() {
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: returnPath(),
      errorCallbackURL: window.location.pathname,
    });
    if (error) {
      setError(
        error.message ?? "Google did not sign you in. Please try again.",
      );
      setBusy(false);
    }
  }

  const form = (
    <>
      <button type="button" className="google" disabled={busy} onClick={signIn}>
        <GoogleLogo />
        Continue with Google
      </button>
      {busy && (
        <p className="muted small" role="status">
          Taking you to Google…
        </p>
      )}
      {error && <p className="error">{error}</p>}
      <p className="muted small auth-legal">
        By continuing you agree to the <a href="/terms">Terms of Use</a> and the{" "}
        <a href="/privacy">Privacy Policy</a>.
      </p>
    </>
  );

  if (inline) return <div className="auth-inline">{form}</div>;
  return (
    <div className="card auth">
      <h2>Start learning</h2>
      <p className="sub">Sign in with your Google account to begin.</p>
      {form}
    </div>
  );
}
