import { useCallback, useEffect, useState } from "react";
import { getAdminActivity } from "../../lib/api";
import type { ActivityData } from "../../lib/api";
import { Empty, ErrorBox, Loading } from "./Notice";
import { ago, longDate } from "./format";

const EVENT_TEXT = {
  signup: "signed up",
  enrollment: "enrolled",
  subscription: "subscribed to",
  completion: "finished",
} as const;
const ACTION_TEXT = {
  grant: "gave access",
  revoke: "revoked access",
  restore: "restored access",
  publish: "published",
  unpublish: "unpublished",
  plan: "changed a plan",
  price: "changed the price of",
  duration: "changed the access period of",
} as const;

export default function Activity({ version }: { version: number }) {
  const [data, setData] = useState<ActivityData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    getAdminActivity()
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load, version]);

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <Loading kind="lists" />;
  return (
    <div className="two-col">
      <section className="card" aria-label="Recent events">
        <h2>Recent events</h2>
        <p className="muted small">
          Sign-ups, subscriptions, enrollments and finished lessons. The latest
          50.
        </p>
        {data.events.length === 0 ? (
          <Empty>Nothing has happened yet.</Empty>
        ) : (
          <ul className="events">
            {data.events.map((e, i) => (
              <li key={`${e.type}-${e.at}-${i}`}>
                <span className={`dot ${e.type}`} aria-hidden="true" />
                <span>
                  <strong className="email-text">{e.email}</strong>{" "}
                  {EVENT_TEXT[e.type]}
                  {e.type === "subscription" && e.detail && <> {e.detail}</>}
                  {e.courseTitle && (
                    <>
                      {" "}
                      {e.type === "completion" ? `${e.detail} of` : "in"}{" "}
                      {e.courseTitle}
                    </>
                  )}
                  {e.type === "enrollment" && e.detail === "manual" && (
                    <> (given by an admin)</>
                  )}
                  <br />
                  <span className="muted small" title={longDate(e.at)}>
                    {ago(e.at)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-label="Admin audit log">
        <h2>Admin audit log</h2>
        <p className="muted small">
          Every change an admin made. The latest 50.
        </p>
        {data.audit.length === 0 ? (
          <Empty>No admin changes yet.</Empty>
        ) : (
          <ul className="events">
            {data.audit.map((a) => (
              <li key={a.id}>
                <span className="dot audit" aria-hidden="true" />
                <span>
                  <strong className="email-text">{a.admin}</strong>{" "}
                  {ACTION_TEXT[a.action]}
                  {a.learner && <> for {a.learner}</>}
                  {a.courseTitle && <> · {a.courseTitle}</>}
                  {a.note && (
                    <>
                      <br />
                      <span className="small">{a.note}</span>
                    </>
                  )}
                  <br />
                  <span className="muted small" title={longDate(a.at)}>
                    {ago(a.at)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
