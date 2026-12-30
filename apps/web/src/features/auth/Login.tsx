import AuthForm from "./AuthForm";
import { setPageMeta } from "../../lib/meta";
import { useEffect } from "react";

// The login page: a picture on one side, the Google sign-in on the other.
export default function Login() {
  useEffect(() => {
    setPageMeta({ title: "Log in", noindex: true });
  }, []);
  return (
    <main className="login">
      <div className="login-art" aria-hidden="true">
        <span className="shape shape-green" />
        <span className="shape shape-orange" />
        <img
          src="/images/login-welcome.webp"
          alt=""
          width="720"
          height="847"
          decoding="async"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      </div>
      <div className="login-panel">
        <a className="back-link" href="/">
          ← Home
        </a>
        <span className="tag">Lessons 1 and 2 are free</span>
        <AuthForm />
        <ul className="login-points">
          <li>Updates are included.</li>
          <li>Learn with your AI app or with visual lessons.</li>
          <li>Join once. Keep learning as AI evolves.</li>
        </ul>
      </div>
    </main>
  );
}
