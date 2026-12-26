// The dashboard's first screen, laid out like a classic course-selling site: one row per course (picture on the
// left, title and facts in the middle, access and the button on the right), separated by thin lines. No boxes.
import { useEffect, useState } from "react";
import type { CourseStatus, Status } from "../../lib/api";
import CardShareMenu from "../../components/CardShareMenu";
import CourseThumb from "../../components/CourseThumb";
import { ALL, filterCourses } from "./courseFilter";

function Thumb({ course }: { course: CourseStatus }) {
  // The title shows through when a course has no picture.
  return (
    <a
      className="home-thumb"
      href={`/learn/${course.id}`}
      tabIndex={-1}
      aria-hidden="true"
    >
      <span>{course.title}</span>
      <CourseThumb courseId={course.id} title={course.title} />
    </a>
  );
}

function CourseRow({
  course,
  category,
}: {
  course: CourseStatus;
  category?: string;
}) {
  const ended = !course.enrolled && Boolean(course.expiredAt);
  const free = course.trialLessons.length;
  const [price, small] = course.enrolled
    ? ["In your plan", "one plan, every course"]
    : ended
      ? ["Your plan ended", "renew to keep learning"]
      : free > 0
        ? [`${free} free lessons`, "then included in a plan"]
        : ["With a plan", "one plan, every course"];
  return (
    <article className="home-row">
      <Thumb course={course} />
      <div className="home-info">
        <h2>
          <a href={`/learn/${course.id}`}>{course.title}</a>
        </h2>
        {course.description && (
          <p className="home-about">{course.description}</p>
        )}
        <p className="home-facts">
          {category && <span className="home-cat">{category}</span>}
          <span>{course.total} lessons</span>
          {course.enrolled && course.doneCount > 0 && (
            <span>
              {course.doneCount} of {course.total} done
            </span>
          )}
        </p>
      </div>
      <div className="home-buy">
        <p className="home-price">
          {price}
          <small>{small}</small>
        </p>
        {course.enrolled ? (
          <a className="home-btn ghost" href={`/learn/${course.id}`}>
            Open course
          </a>
        ) : ended ? (
          <a className="home-btn ghost" href="/pricing">
            Renew my plan
          </a>
        ) : (
          <a className="home-btn" href={`/learn/${course.id}`}>
            Try free
          </a>
        )}
      </div>
      <CardShareMenu courseId={course.id} title={course.title} />
    </article>
  );
}

// The chosen tab and the search live in the address (?category=...&q=...), so coming back from a course, or
// reloading, shows the same list.
const readParam = (name: string) =>
  new URLSearchParams(window.location.search).get(name) ?? "";

export default function Home({ status }: { status: Status }) {
  const { courses, categories = [] } = status;
  const [query, setQuery] = useState(() => readParam("q"));
  const [picked, setPicked] = useState(() => readParam("category") || ALL);

  // Every category gets a tab, also one with no course yet. An unknown one in the address means All.
  const tabs = categories;
  const active = tabs.some((t) => t.id === picked) ? picked : ALL;
  const { shown, counts, total } = filterCourses(
    courses,
    categories,
    active,
    query,
  );
  const nameOf = new Map(categories.map((c) => [c.id, c.name]));

  useEffect(() => {
    const url = new URL(window.location.href);
    const set = (key: string, value: string) =>
      value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
    set("q", query.trim());
    set("category", active === ALL ? "" : active);
    try {
      window.history.replaceState(window.history.state, "", url);
    } catch {
      /* ignore: the list still filters on screen */
    }
  }, [query, active]);

  return (
    <>
      <div className="home-head">
        <h1>All courses</h1>
        <p className="muted">Learn by building. One plan opens every course.</p>
      </div>

      {courses.length === 0 && (
        <p className="muted">New courses are coming soon.</p>
      )}

      {courses.length > 0 && (
        <div className="home-bar">
          {tabs.length > 0 && (
            <div
              className="home-cats"
              role="group"
              aria-label="Course category"
            >
              {[{ id: ALL, name: "All" }, ...tabs].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={active === t.id ? "on" : ""}
                  aria-pressed={active === t.id}
                  onClick={() => setPicked(t.id)}
                >
                  {t.name}
                  <span>{t.id === ALL ? total : (counts[t.id] ?? 0)}</span>
                </button>
              ))}
            </div>
          )}
          <div className="home-search">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
            </svg>
            <input
              type="search"
              value={query}
              placeholder="Search courses or lessons"
              aria-label="Search courses or lessons"
              autoComplete="off"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                ×
              </button>
            )}
          </div>
        </div>
      )}

      <p className="sr-only" role="status">
        {query.trim() ? `${shown.length} courses found` : ""}
      </p>

      {courses.length > 0 && shown.length === 0 && !query.trim() && (
        <div className="home-empty">
          <p>
            <strong>{nameOf.get(active)} courses are coming soon.</strong>
          </p>
          <button
            type="button"
            className="small-btn"
            onClick={() => setPicked(ALL)}
          >
            See all courses
          </button>
        </div>
      )}

      {courses.length > 0 && shown.length === 0 && query.trim() && (
        <div className="home-empty">
          <p>
            <strong>No course matches “{query.trim()}”</strong>
            {active !== ALL && total > 0
              ? ` in ${nameOf.get(active)}.`
              : ". Try a shorter or different word."}
          </p>
          {active !== ALL && total > 0 ? (
            <button
              type="button"
              className="small-btn"
              onClick={() => setPicked(ALL)}
            >
              Show {total} from all categories
            </button>
          ) : (
            <button
              type="button"
              className="small-btn"
              onClick={() => setQuery("")}
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {shown.length > 0 && (
        <div className="home-list">
          {shown.map((c) => (
            <CourseRow
              key={c.id}
              course={c}
              category={active === ALL ? nameOf.get(c.category) : undefined}
            />
          ))}
        </div>
      )}
    </>
  );
}
