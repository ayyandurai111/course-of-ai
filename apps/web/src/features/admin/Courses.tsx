import { useState } from "react";
import { setPublished } from "../../lib/api";
import type { AdminCourse } from "../../lib/api";
import ConfirmDialog from "./ConfirmDialog";
import { Empty, Notice } from "./Notice";
import type { Message } from "./Notice";
import Icon from "../../components/Icon";
import CourseThumb from "../../components/CourseThumb";

export default function Courses({
  courses,
  onChanged,
}: {
  courses: AdminCourse[];
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<AdminCourse | null>(null);
  const [message, setMessage] = useState<Message>(null);

  async function change(c: AdminCourse, published: boolean) {
    setBusy(c.id);
    setMessage(null);
    try {
      await setPublished(c.id, published);
      setMessage({
        kind: "ok",
        text: `${c.title} is now ${published ? "published" : "unpublished"}.`,
      });
      setConfirm(null);
      onChanged();
    } catch (e) {
      setMessage({ kind: "err", text: (e as Error).message });
      setConfirm(null);
    } finally {
      setBusy(null);
    }
  }

  if (courses.length === 0)
    return <Empty>No courses yet. Add one with npm run courses:push.</Empty>;
  return (
    <>
      <Notice message={message} />
      {courses.map((c) => (
        <section className="card" key={c.id} aria-label={c.title}>
          <div className="admin-course-thumb">
            <CourseThumb courseId={c.id} title={c.title} />
          </div>
          <div className="course-head">
            <h2>{c.title}</h2>
            <span className={`state-pill ${c.published ? "live" : "draft"}`}>
              {c.published ? "Published" : "Not published"}
            </span>
          </div>
          <p className="muted">
            {c.enrolled} enrolled · {c.completed} finished · average progress{" "}
            {c.avgPercent}% · completion rate {c.completionRate}%
          </p>
          <div className="actions left">
            {c.published ? (
              <button
                className="secondary"
                disabled={busy === c.id}
                onClick={() => setConfirm(c)}
              >
                <Icon name="eyeOff" />
                Unpublish
              </button>
            ) : (
              <button
                className="primary"
                disabled={busy === c.id}
                onClick={() => change(c, true)}
              >
                <Icon name="upload" />
                {busy === c.id ? "Saving…" : "Publish"}
              </button>
            )}
            <span className="muted small">
              {c.published
                ? "Visitors can see this course. Enrolled learners keep it either way."
                : "Visitors cannot see this course. Enrolled learners keep it."}
            </span>
          </div>
          <ul className="funnel" aria-label={`${c.title} lesson funnel`}>
            {c.lessons.map((l) => (
              <li key={l.number}>
                <span>{l.title.replace(/^Lesson \d+:\s*/, "")}</span>
                <span className="bar" aria-hidden="true">
                  <span
                    style={{
                      width: `${c.enrolled ? Math.round((l.done / c.enrolled) * 100) : 0}%`,
                    }}
                  />
                </span>
                <span className="info">
                  {l.done} done
                  {l.inProgress > 0 && ` · ${l.inProgress} on it now`}
                  {l.dropOff > 0 && (
                    <span className="drop"> · −{l.dropOff}%</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p className="muted small">
            “on it now” means they opened the lesson but have not finished it.
            “−%” is how many learners who finished the lesson before never
            opened this one. A big number means learners stop before it.
          </p>
        </section>
      ))}
      {confirm && (
        <ConfirmDialog
          title="Unpublish this course?"
          message={`“${confirm.title}” will disappear from the public course list. Learners who are already enrolled keep their access.`}
          confirmLabel="Unpublish"
          busy={busy === confirm.id}
          onConfirm={() => change(confirm, false)}
          onCancel={() => setConfirm(null)}
        />
      )}
    </>
  );
}
