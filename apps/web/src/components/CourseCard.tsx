import { useState } from "react";
import { joinNames, lessonName } from "../lib/api";
import { accessLine } from "../lib/access";
import type { CourseStatus } from "../lib/api";
import CardShareMenu from "./CardShareMenu";
import CourseThumb from "./CourseThumb";
import CourseLessonsModal from "./CourseLessonsModal";
import PriceTag from "./PriceTag";
import Icon from "./Icon";

// The one thing an enrolled learner does next: say a sentence to their AI teacher. One click copies it.
function CopyPhrase({ phrase, compact = false }: { phrase: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(phrase);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* the sentence is shown on the page, so the person can type it by hand */
    }
  }
  return (
    <div className="copy-line">
      <span className="copy-text">“{phrase}”</span>
      <button type="button" className="small-btn copy-btn" onClick={copy}>
        <Icon name={copied ? "check" : "copy"} />
        {copied ? "Copied" : "Copy"}
      </button>
      <span className={compact ? "sr-only" : "muted small"} role="status">
        {copied ? "Now paste it into your AI app." : compact ? "" : "Then paste it into your AI app."}
      </span>
    </div>
  );
}

export default function CourseCard({
  course,
  multi = false,
  poster = false,
  busy = false,
  onEnroll,
}: {
  course: CourseStatus;
  busy?: boolean;
  onEnroll?: () => void;
  // The learner has more than one enrolled course: the copy phrase names the course.
  multi?: boolean;
  // Poster style for the "All courses" tab: enrolled courses show an "Enrolled" pill instead of a price.
  poster?: boolean;
}) {
  const [lessonsOpen, setLessonsOpen] = useState(false);
  const done = course.doneCount;
  // Show lesson names, never numbers.
  const titleOf = (n: number) =>
    (course.lessons.find((l) => l.number === n)?.title ?? "the next lesson").replace(/^Lesson \d+:\s*/, "");
  const started = done > 0 || course.resume !== null;
  const finished = course.total > 0 && done >= course.total;
  const access = accessLine(course);
  const free = course.priceCents <= 0;

  if (poster && course.enrolled) {
    return (
      <div className="course-wrap">
        <button
          type="button"
          className="course course-poster poster-btn"
          aria-label={`${course.title}: see all lessons`}
          onClick={() => setLessonsOpen(true)}
        >
          <CourseThumb courseId={course.id} title={course.title} />
          <div className="poster-bar">
            <div className="poster-row">
              <h3>{course.title}</h3>
              <p className="price-tag enrolled-pill">Enrolled ✓</p>
            </div>
          </div>
        </button>
        <CardShareMenu courseId={course.id} title={course.title} />
        {lessonsOpen && <CourseLessonsModal course={course} onClose={() => setLessonsOpen(false)} />}
      </div>
    );
  }

  if (course.enrolled) {
    const status = finished ? "Finished" : started ? "In progress" : "Enrolled";
    const verb = started ? "Continue" : "Start";
    const phrase = multi ? `${verb} ${course.title}.` : `${verb} my course.`;

    // Simple, medium-size card: thumbnail, name, progress, and the one thing to do next.
    return (
      <article className="course course-row course-wrap">
        <CardShareMenu courseId={course.id} title={course.title} />
        <div className="mc-grid">
          <button
            type="button"
            className="mc-thumb mc-open"
            aria-label={`${course.title}: see all lessons`}
            onClick={() => setLessonsOpen(true)}
          >
            <CourseThumb courseId={course.id} title={course.title} />
          </button>
          <div className="mc-body">
            <div className="row-title">
              <h3>
                <button type="button" className="title-btn" onClick={() => setLessonsOpen(true)}>
                  {course.title}
                </button>
              </h3>
              <span className={`badge ${finished ? "fin" : started ? "prog" : ""}`}>{status}</span>
              {course.flag && (
                <span
                  className="badge flag-updated"
                  title="Some lessons were added or changed since you joined"
                >
                  Updated
                </span>
              )}
            </div>
            <div
              className="progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={course.percent}
              aria-label={`${course.title} progress`}
            >
              <div className="progress-fill" style={{ width: `${course.percent}%` }} />
            </div>
            <p className="progress-text">
              <strong>{course.percent}%</strong> · {done} of {course.total} lessons done
              {course.nextLesson !== null
                ? ` · up next: ${titleOf(course.nextLesson)}`
                : " · course complete"}
            </p>
            {access && (
              <p className={`access-line${access.tone === "soon" ? " soon" : ""}`}>
                <Icon name="clock" />
                {access.text}
              </p>
            )}
            {course.resume && (
              <p className="muted small resume-line">
                ▶ {titleOf(course.resume.lesson)}, step {course.resume.step} of {course.resume.total}
              </p>
            )}
            {course.goal && (
              <p className="goal">
                <strong>Your agent:</strong> {course.goal}
              </p>
            )}
            <button type="button" className="small-btn lessons-btn" onClick={() => setLessonsOpen(true)}>
              <Icon name="book" />
              See all lessons
            </button>
            {course.nextLesson !== null && <CopyPhrase phrase={phrase} compact />}
          </div>
        </div>
        {lessonsOpen && <CourseLessonsModal course={course} onClose={() => setLessonsOpen(false)} />}
      </article>
    );
  }

  // Not enrolled yet: a poster card. The thumbnail fills the card, the title and price pill sit on a
  // dark strip at the bottom. The whole card opens the course page (description, lessons, buy / start).
  return (
    <div className="course-wrap">
      <a className="course course-poster" href={`/courses/${course.id}`} aria-label={course.title}>
        <CourseThumb courseId={course.id} title={course.title} />
        {(free || course.trialJoined) && (
          <span className="free-ribbon">{free ? "Free" : "Free trial"}</span>
        )}
        <div className="poster-bar">
          <div className="poster-row">
            <h3>{course.title}</h3>
            <PriceTag cents={course.priceCents} currency={course.currency} />
          </div>
          {course.trialLessons.length > 0 && (
            <p className="trial-note">Free trial: {joinNames(course.trialLessons.map(lessonName))}</p>
          )}
        </div>
      </a>
      <CardShareMenu courseId={course.id} title={course.title} />
      {free && onEnroll && (
        <button type="button" className="primary free-enroll-btn" onClick={onEnroll} disabled={busy}>
          <Icon name="play" />
          {busy ? "Enrolling…" : "Enroll free"}
        </button>
      )}
    </div>
  );
}
