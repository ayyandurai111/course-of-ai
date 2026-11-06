import { useEffect, useState } from "react";
import CourseThumb from "../../components/CourseThumb";
import {
  getCourseDetail,
  getStatus,
  joinNames,
  lessonName,
} from "../../lib/api";
import type { CourseDetail as Detail } from "../../lib/api";
import { formatMoney } from "../../lib/money";
import { courseOgImage, setPageMeta } from "../../lib/meta";
import { CourseDetailSkeleton } from "../../components/Skeleton";
import Icon from "../../components/Icon";
import FreeEnrollButton from "../../components/FreeEnrollButton";

// The page for one course: what you learn, the price, and the Buy button.
export default function CourseDetail({
  id,
  signedIn = false,
}: {
  id: string;
  signedIn?: boolean;
}) {
  const [course, setCourse] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  // What this learner already has for the course (only asked when signed in). A failed answer changes nothing:
  // the page then simply shows the normal buttons.
  const [mine, setMine] = useState<{
    enrolled: boolean;
    trialJoined: boolean;
  } | null>(null);

  useEffect(() => {
    if (!signedIn) {
      setMine(null);
      return;
    }
    getStatus()
      .then((s) => {
        const c = s.courses.find((x) => x.id === id);
        setMine(
          c ? { enrolled: c.enrolled, trialJoined: c.trialJoined } : null,
        );
      })
      .catch(() => setMine(null));
  }, [id, signedIn]);

  useEffect(() => {
    getCourseDetail(id)
      .then((c) => {
        setCourse(c);
        setPageMeta({
          title: c.title,
          description: c.description,
          path: `/courses/${c.id}`,
          image: courseOgImage(c.id),
        });
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  if (error)
    return (
      <main className="center">
        <p className="error">{error}</p>
        <p>
          <a href="/">← See all courses</a>
        </p>
      </main>
    );
  if (!course) return <CourseDetailSkeleton />;

  const paid = course.price_cents > 0;
  return (
    <main className="shop">
      <p>
        <a href="/">← All courses</a>
      </p>
      <div className="shop-grid">
        <div>
          <h1>{course.title}</h1>
          <p className="lead">{course.description}</p>
          {course.topics.length > 0 && (
            <ul className="chips" aria-label="Topics">
              {course.topics.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          {course.highlights.length > 0 && (
            <section>
              <h2>What you will learn</h2>
              {/* numbers start at 1 and match the real lesson numbers (Introduction is lesson 1) */}
              <ol className="learn-list">
                {course.highlights.map((h) => (
                  <li key={h}>{h.replace(/^Lesson \d+:\s*/, "")}</li>
                ))}
              </ol>
            </section>
          )}
          <section>
            <h2>How it works</h2>
            <ul>
              <li>Connect your AI app once. It becomes your teacher.</li>
              <li>
                You build a real agent for your own goal, lesson by lesson.
              </li>
              <li>The lesson code runs on your own computer.</li>
            </ul>
          </section>
        </div>

        <aside className="card buy-card" aria-label="Buy this course">
          <CourseThumb courseId={course.id} title={course.title} />
          <p className="price">
            {paid ? formatMoney(course.price_cents, course.currency) : "Free"}
          </p>
          {!paid && (
            <p className="muted small">
              Free account. Updates are included.
              {course.lessonCount > 0 && ` ${course.lessonCount} lessons.`}
            </p>
          )}
          {mine?.enrolled ? (
            <a className="primary buy-btn" href="/dashboard#mine">
              <Icon name="book" />
              Open in My courses
            </a>
          ) : paid ? (
            <>
              <a className="primary buy-btn" href={`/checkout/${course.id}`}>
                <Icon name="card" />
                {`Buy for ${formatMoney(course.price_cents, course.currency)}`}
              </a>
              {mine?.trialJoined ? (
                <a className="secondary buy-btn" href="/dashboard#mine">
                  <Icon name="book" />
                  In My courses (free trial)
                </a>
              ) : (
                <FreeEnrollButton
                  courseId={course.id}
                  signedIn={signedIn}
                  trial
                />
              )}
            </>
          ) : (
            <FreeEnrollButton courseId={course.id} signedIn={signedIn} />
          )}
          {paid && !mine?.enrolled && (
            <p className="muted small">
              {course.trialLessons.length > 0
                ? `Free enroll gives you ${joinNames(course.trialLessons.map(lessonName))} for free.`
                : "Free enroll gives you the first lessons for free."}
            </p>
          )}
          {paid && (
            <p className="muted small">
              All sales are final. No GST is added. Please read the{" "}
              <a href="/refund">Refund Policy</a> before you pay.
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}
