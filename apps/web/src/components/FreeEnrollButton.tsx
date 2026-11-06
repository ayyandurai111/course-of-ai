import { useEffect, useRef, useState } from "react";
import { enroll, enrollTrial } from "../lib/api";
import { authClient } from "../lib/auth";
import Icon from "./Icon";

// "Free enroll" button.
//   trial = false: the course costs nothing. Enrolling gives the whole course.
//   trial = true:  the course is paid. Enrolling joins the FREE TRIAL only (the first lessons). The course then
//                  shows in My courses with a "Free trial" ribbon, and the Buy button stays the way to unlock the rest.
// Signed in: enrolls right here, then opens My courses.
// Signed out: a free course goes to the checkout page (which asks for the login first). A trial goes straight to
// Google sign-in and comes back to this course page with ?free=1, where the enroll finishes by itself.
export default function FreeEnrollButton({
  courseId,
  signedIn,
  trial = false,
}: {
  courseId: string;
  signedIn: boolean;
  trial?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resumed = useRef(false);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      await (trial ? enrollTrial(courseId) : enroll(courseId));
      window.location.assign("/dashboard#mine");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  async function signInThenEnroll() {
    setBusy(true);
    setError(null);
    const { error: e } = await authClient.signIn.social({
      provider: "google",
      callbackURL: `/courses/${courseId}?free=1`,
      errorCallbackURL: `/courses/${courseId}`,
    });
    if (e) {
      setError(e.message ?? "Google did not sign you in. Please try again.");
      setBusy(false);
    }
  }

  // Back from Google with ?free=1: finish the enroll the learner asked for, once.
  useEffect(() => {
    if (!trial || !signedIn || resumed.current) return;
    if (new URLSearchParams(window.location.search).get("free") !== "1") return;
    resumed.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    void go();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trial, signedIn]);

  const cls = trial ? "secondary buy-btn" : "primary buy-btn";
  const label = busy ? "Enrolling…" : "Free enroll";

  if (!signedIn && !trial)
    return (
      <a className={cls} href={`/checkout/${courseId}`}>
        <Icon name="play" />
        Enroll free
      </a>
    );
  return (
    <>
      <button
        type="button"
        className={cls}
        onClick={signedIn ? go : signInThenEnroll}
        disabled={busy}
      >
        <Icon name="play" />
        {trial ? label : busy ? "Enrolling…" : "Enroll free"}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
