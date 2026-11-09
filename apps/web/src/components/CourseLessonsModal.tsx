import { useRef } from "react";
import { lessonName } from "../lib/api";
import type { CourseStatus } from "../lib/api";
import { useDialog } from "../features/admin/useDialog";
import CourseThumb from "./CourseThumb";
import Icon from "./Icon";

// A full-page window for an enrolled course: the course thumbnail and title on top, then every lesson by
// name. Lessons added after the learner joined carry a "New" tag, changed ones an "Updated" tag.
export default function CourseLessonsModal({
  course,
  onClose,
}: {
  course: CourseStatus;
  onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useDialog(box, onClose);
  const titleId = `lessons-${course.id}`;

  return (
    <div className="lessons-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={box} tabIndex={-1}>
      <div className="lessons-modal-bar">
        <button type="button" className="small-btn" onClick={onClose} aria-label="Close">
          <Icon name="x" />
          Close
        </button>
      </div>
      <div className="lessons-modal-body">
        <div className="lessons-hero">
          <div className="lessons-hero-thumb">
            <CourseThumb courseId={course.id} title={course.title} />
          </div>
          <div>
            <h2 id={titleId}>{course.title}</h2>
            <p className="muted">
              {course.doneCount} of {course.total} lessons done · {course.percent}%
            </p>
          </div>
        </div>
        <ol className="lesson-list">
          {course.lessons.map((l) => (
            <li key={l.number} className={`lesson-item ${l.state}`}>
              <span className="lesson-name">{lessonName(l.title)}</span>
              {l.flag === "new" && <span className="flag flag-new">New</span>}
              {l.flag === "updated" && <span className="flag flag-updated">Updated</span>}
              <span className="lesson-state">
                {l.state === "done" ? "Done" : l.state === "current" ? "Up next" : ""}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
