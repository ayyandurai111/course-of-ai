import { useCallback, useEffect, useRef, useState } from "react";
import { getAdminLearner, setAccess } from "../../lib/api";
import type { AccessMode, LearnerDetail } from "../../lib/api";
import ConfirmDialog from "./ConfirmDialog";
import { ErrorBox, Loading, Notice } from "./Notice";
import type { Message } from "./Notice";
import { ago, longDate, shortDate, stoppedAt } from "./format";
import { useDialog } from "./useDialog";

type Pending = { mode: AccessMode; course: string; title: string };

const WORDS: Record<AccessMode, { title: string; verb: string; done: string }> =
  {
    grant: { title: "Give access?", verb: "Give access", done: "Access given" },
    revoke: {
      title: "Revoke access?",
      verb: "Revoke access",
      done: "Access revoked",
    },
    restore: {
      title: "Restore access?",
      verb: "Restore access",
      done: "Access restored",
    },
  };

export default function LearnerPanel(props: {
  userId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [data, setData] = useState<LearnerDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [saving, setSaving] = useState(false);
  const [grantCourse, setGrantCourse] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  useDialog(boxRef, props.onClose, false);

  const load = useCallback(() => {
    setError(null);
    getAdminLearner(props.userId)
      .then((d) => {
        setData(d);
        setGrantCourse((c) =>
          d.grantable.some((g) => g.id === c) ? c : (d.grantable[0]?.id ?? ""),
        );
      })
      .catch((e: Error) => setError(e.message));
  }, [props.userId]);
  useEffect(load, [load]);

  async function confirmed() {
    if (!pending) return;
    setSaving(true);
    setMessage(null);
    try {
      await setAccess(props.userId, pending.course, pending.mode);
      setMessage({
        kind: "ok",
        text: `${WORDS[pending.mode].done}: ${pending.title}.`,
      });
      setPending(null);
      load();
      props.onChanged();
    } catch (e) {
      setMessage({ kind: "err", text: (e as Error).message });
      setPending(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div
        className="overlay"
        onMouseDown={(e) => e.target === e.currentTarget && props.onClose()}
      >
        <div
          className="drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="learner-title"
          tabIndex={-1}
          ref={boxRef}
        >
          <div className="drawer-head">
            <h2 id="learner-title">Learner</h2>
            <button
              className="small-btn close"
              onClick={props.onClose}
              aria-label="Close learner details"
            >
              ✕
            </button>
          </div>

          {error ? (
            <ErrorBox message={error} onRetry={load} />
          ) : !data ? (
            <Loading kind="drawer" />
          ) : (
            <>
              <p className="email-text big">{data.email}</p>
              <dl className="facts">
                <div>
                  <dt>Joined</dt>
                  <dd title={longDate(data.joinedAt)}>
                    {shortDate(data.joinedAt)}
                  </dd>
                </div>
                <div>
                  <dt>Last sign-in</dt>
                  <dd title={longDate(data.lastSignIn)}>
                    {data.lastSignIn ? ago(data.lastSignIn) : "never"}
                  </dd>
                </div>
              </dl>
              <Notice message={message} />

              {data.courses.length === 0 && (
                <p className="muted">
                  This learner is not enrolled in any course.
                </p>
              )}
              {data.courses.map((c) => (
                <section
                  className="learner-course"
                  key={c.courseId}
                  aria-label={c.courseTitle}
                >
                  <div className="course-head">
                    <h3>{c.courseTitle}</h3>
                    <span
                      className={`state-pill ${c.status === "active" ? (c.expired ? "warn" : "live") : "draft"}`}
                    >
                      {c.status === "active"
                        ? c.expired
                          ? "Expired"
                          : "Active"
                        : "Revoked"}
                    </span>
                  </div>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-valuenow={c.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${c.courseTitle} progress`}
                  >
                    <div
                      className="progress-fill"
                      style={{ width: `${c.percent}%` }}
                    />
                  </div>
                  <p className="progress-text">
                    {c.doneCount} of {c.total} lessons ({c.percent}%)
                    {c.completed && " · finished"}
                  </p>
                  <dl className="facts">
                    <div>
                      <dt>Stopped at</dt>
                      <dd>{stoppedAt(c.resume)}</dd>
                    </div>
                    <div>
                      <dt>Last active</dt>
                      <dd title={longDate(c.lastActive)}>
                        {c.lastActive ? ago(c.lastActive) : "never"}
                      </dd>
                    </div>
                    <div>
                      <dt>Enrolled</dt>
                      <dd>
                        {shortDate(c.enrolledAt)} (
                        {c.source === "manual"
                          ? "given by an admin"
                          : c.source === "plan"
                            ? `${c.planName ?? "a"} plan`
                            : c.source}
                        )
                      </dd>
                    </div>
                    <div>
                      <dt>{c.expired ? "Access ended" : "Access ends"}</dt>
                      <dd>
                        {c.expiresAt ? shortDate(c.expiresAt) : "no end date"}
                      </dd>
                    </div>
                  </dl>
                  <p className="goal-text">
                    <strong>Goal:</strong> {c.goal ?? "not set yet"}
                  </p>
                  {c.source === "plan" ? (
                    <p className="muted small">
                      This course comes from a subscription plan. It closes when
                      the plan ends or is refunded.
                    </p>
                  ) : (
                    <button
                      className={
                        c.status === "active" ? "secondary" : "primary"
                      }
                      disabled={saving}
                      onClick={() =>
                        setPending({
                          mode: c.status === "active" ? "revoke" : "restore",
                          course: c.courseId,
                          title: c.courseTitle,
                        })
                      }
                    >
                      {c.status === "active"
                        ? "Revoke access"
                        : "Restore access"}
                    </button>
                  )}
                </section>
              ))}

              <section
                className="learner-course grant"
                aria-label="Give access to a course"
              >
                <h3>Give access</h3>
                {data.grantable.length === 0 ? (
                  <p className="muted small">
                    This learner already has every course.
                  </p>
                ) : (
                  <div className="grant-row">
                    <label>
                      <span className="sr-only">Course</span>
                      <select
                        value={grantCourse}
                        onChange={(e) => setGrantCourse(e.target.value)}
                      >
                        {data.grantable.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="primary"
                      disabled={saving || !grantCourse}
                      onClick={() =>
                        setPending({
                          mode: "grant",
                          course: grantCourse,
                          title:
                            data.grantable.find((g) => g.id === grantCourse)
                              ?.title ?? grantCourse,
                        })
                      }
                    >
                      Give access
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
      {pending && data && (
        <ConfirmDialog
          title={WORDS[pending.mode].title}
          message={`${WORDS[pending.mode].verb} to “${pending.title}” for ${data.email}?`}
          confirmLabel={WORDS[pending.mode].verb}
          danger={pending.mode === "revoke"}
          busy={saving}
          onConfirm={confirmed}
          onCancel={() => !saving && setPending(null)}
        />
      )}
    </>
  );
}
