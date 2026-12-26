import { useState } from "react";
import { addTeamMember, removeTeamMember } from "../../lib/api";
import type { MySubscription } from "../../lib/api";

// The buyer of a team plan adds or removes the other accounts it covers.
export default function TeamSeats({
  sub,
  onChanged,
}: {
  sub: MySubscription;
  onChanged: () => Promise<unknown>;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const full = sub.members.length + 1 >= sub.seats;

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setProblem(null);
    try {
      await fn();
      await onChanged();
      setEmail("");
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="plan-field">
      <span className="muted small">
        {Math.min(sub.members.length + 1, sub.seats)} of {sub.seats} accounts
        used (including you) · {sub.changesLeft} member changes left (30 days)
      </span>
      <ul className="plan-course-list">
        {sub.members.map((m) => (
          <li key={m}>
            <span>{m}</span>{" "}
            <button
              type="button"
              className="small-btn"
              disabled={busy}
              onClick={() => run(() => removeTeamMember(sub.planId, m))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      {!full && (
        <form
          className="actions left"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => addTeamMember(sub.planId, email));
          }}
        >
          <input
            type="email"
            required
            aria-label="Member's Google email"
            placeholder="Member's Google email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="secondary" type="submit" disabled={busy}>
            Add
          </button>
        </form>
      )}
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
