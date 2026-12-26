// /learn/<course>[/<lesson>]: the visual lessons of a course, for a signed-in learner.
// The lesson list and each visual come from the server, which decides what this learner may open (same rule as the
// AI app). Nothing about a lesson that is closed ever reaches the browser.
import {
  type ComponentProps,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type ApiError,
  type VisualOpen,
  getStatus,
  getVisualList,
  openVisual,
  saveVisualPosition,
  saveVisualResult,
} from "../../lib/api";
import { Check, Lock, ChevronLeft, ChevronRight } from "lucide-react";
import NextStep from "./NextStep";
import VisualPlayer from "./VisualPlayer";
import { readNavOpen, saveNavOpen } from "../../lib/visualNav";
import {
  LessonListSkeleton,
  LessonSkeleton,
  Sk,
} from "../../components/Skeleton";
import type { LessonRow } from "./types";
import "./visual.css";

const parse = (path: string) => {
  const [, , course = "", lesson = ""] = path.split("/");
  const n = Number(lesson);
  return { course, lesson: Number.isInteger(n) && n > 0 ? n : null };
};

const why = (r: LessonRow) =>
  r.reason === "paid"
    ? "Full course"
    : r.reason === "locked"
      ? ""
      : !r.hasVisual
        ? "Coming soon"
        : "";
const lockNote = (r: LessonRow) =>
  r.reason === "locked" ? "Opens after the lessons before it" : undefined;

// `embedded` is the group-study page: the lesson sits next to the meeting for the course in `courseProp`. It never
// touches the address bar (the page stays /study), keeps the lesson list closed until asked, and leaves out the footer card.
//
// Group study also passes: `lessonProp` + `followStep` (the leader's place, which this page then shows), and `onPlace`
// (called with the lesson and step on screen, so the leader's place can be shared). Nothing here widens access: every
// lesson is still opened through the same server check as on /learn.
export default function VisualPage({
  courseProp,
  embedded = false,
  lessonProp,
  followStep,
  onPlace,
}: {
  courseProp?: string;
  embedded?: boolean;
  lessonProp?: number | null;
  followStep?: number | null;
  onPlace?: (lesson: number, step: number) => void;
} = {}) {
  const parsed = embedded
    ? { course: courseProp ?? "", lesson: null }
    : parse(window.location.pathname);
  const course = parsed.course;
  const fromPath = parsed.lesson;
  const [rows, setRows] = useState<LessonRow[] | null>(null);
  const [title, setTitle] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<number | null>(fromPath);
  const [opened, setOpened] = useState<VisualOpen | null>(null);
  const [blocked, setBlocked] = useState<{
    message: string;
    reason?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  // The lesson list can be hidden to give the diagram and the reading more room. The choice is remembered.
  const [navOpen, setNavOpen] = useState(() => readNavOpen(embedded));
  const toggleNav = () =>
    setNavOpen((o) => {
      if (!embedded) saveNavOpen(!o);
      return !o;
    });
  // The course name for the heading. `titleDone` is true once the answer is in, even an empty one, so the grey bar
  // can never stay on screen for good when the name is missing or the request fails.
  const [titleDone, setTitleDone] = useState(false);

  // The lesson list (and the course name for the heading).
  useEffect(() => {
    let alive = true;
    getVisualList(course)
      .then((r) => {
        if (!alive) return;
        setRows(r.lessons);
        // No lesson in the address: continue where the learner stopped. First visit: the first open lesson.
        const start =
          fromPath ??
          r.last?.lesson ??
          r.lessons.find((l) => l.open && l.hasVisual && l.state !== "done")
            ?.number ??
          r.lessons.find((l) => l.open && l.hasVisual)?.number ??
          null;
        if (!embedded && fromPath === null && start !== null)
          window.history.replaceState(null, "", `/learn/${course}/${start}`);
        setCurrent((c) => c ?? start);
      })
      .catch(
        (e: ApiError) =>
          alive &&
          setError(
            e.status === 404 ? "We could not find that course." : e.message,
          ),
      );
    getStatus()
      .then(
        (s) =>
          alive &&
          setTitle(s.courses.find((c) => c.id === course)?.title ?? ""),
      )
      .catch(() => undefined)
      .finally(() => alive && setTitleDone(true));
    return () => {
      alive = false;
    };
    // `fromPath` is only the address the page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course]);

  // Group study: show the lesson the leader is on.
  useEffect(() => {
    if (embedded && lessonProp) setCurrent(lessonProp);
  }, [embedded, lessonProp]);

  // The visual of the chosen lesson.
  useEffect(() => {
    if (current === null) return;
    let alive = true;
    setLoading(true);
    setOpened(null);
    setBlocked(null);
    openVisual(course, current)
      .then((v) => alive && setOpened(v))
      .catch(
        (e: ApiError) =>
          alive && setBlocked({ message: e.message, reason: e.reason }),
      )
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [course, current]);

  // The browser's back button moves between lessons without reloading the page.
  useEffect(() => {
    if (embedded) return;
    const onPop = () => setCurrent(parse(window.location.pathname).lesson);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [embedded]);

  const choose = (n: number) => {
    if (embedded) onPlace?.(n, 1);
    if (!embedded) window.history.pushState(null, "", `/learn/${course}/${n}`);
    setCurrent(n);
    if (embedded || window.innerWidth < 900) setNavOpen(false);
    if (!embedded) window.scrollTo({ top: 0 });
  };

  const finish = useCallback(
    (score: number) => {
      if (current === null) return;
      saveVisualResult(course, current, score)
        .then((r) => {
          setRows(
            (all) =>
              all &&
              all.map((l) => (l.number === current ? { ...l, result: r } : l)),
          );
          setOpened((o) => (o ? { ...o, result: r } : o));
          // Finishing the quiz opens the next visual lesson: ask the server again.
          getVisualList(course)
            .then((list) => setRows(list.lessons))
            .catch(() => undefined);
        })
        .catch(() => undefined); // the quiz still works; only the saved result is missing
    },
    [course, current],
  );

  // Saving the place. Clicking quickly through the steps sends one request, not one per click (the server limits
  // requests per minute); leaving the lesson or the page sends what is still waiting.
  const pending = useRef<{
    course: string;
    lesson: number;
    step: number;
    reached: number;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    saveVisualPosition(p.course, p.lesson, p.step, p.reached).catch(
      () => undefined, // the lesson still works; only the saved place is missing
    );
  }, []);
  const openedLesson = opened?.lesson;
  const onStep = useCallback(
    (step: number, reached: number) => {
      if (openedLesson === undefined) return;
      if (pending.current && pending.current.lesson !== openedLesson) flush();
      if (embedded) onPlace?.(openedLesson, step);
      pending.current = { course, lesson: openedLesson, step, reached };
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 1500);
    },
    [course, openedLesson, flush, embedded, onPlace],
  );
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [current, flush]);

  // What follows this lesson: the next visual lesson this learner can have, or else the paid part of the course.
  const later = rows?.filter((l) => l.number > (current ?? 0)) ?? [];
  const following = later.find((l) => l.hasVisual && l.reason !== "paid");
  const next: ComponentProps<typeof VisualPlayer>["next"] = following
    ? {
        state: following.open ? "open" : "pending",
        onOpen: () => choose(following.number),
      }
    : later.some((l) => l.reason === "paid")
      ? { state: "paid", onOpen: () => undefined }
      : null;
  const doneCount = rows?.filter((l) => l.state === "done").length ?? 0;
  const visualTotal = rows?.filter((l) => l.hasVisual).length ?? 0;

  if (error)
    return (
      <main className="visual">
        <p role="alert">{error}</p>
        <a href="/dashboard">← Your courses</a>
      </main>
    );

  return (
    <main className={embedded ? "visual embedded" : "visual"}>
      <header className="top">
        <button
          type="button"
          className="navtoggle"
          aria-label={navOpen ? "Hide lessons" : "Show lessons"}
          title={navOpen ? "Hide lessons" : "Show lessons"}
          aria-expanded={navOpen}
          aria-controls="lesson-list"
          onClick={toggleNav}
        >
          {navOpen ? (
            <ChevronLeft size={20} aria-hidden />
          ) : (
            <ChevronRight size={20} aria-hidden />
          )}
        </button>
        {title ? (
          <strong>{title}</strong>
        ) : !titleDone ? (
          <Sk h="1.1rem" w="min(14rem, 45%)" />
        ) : (
          <strong>{course.replace(/-/g, " ")}</strong>
        )}
        {rows === null && (
          <span className="progress" aria-hidden="true">
            <Sk h="0.5rem" w="140px" className="sk-round" />
            <Sk h="0.8rem" w="4.5rem" />
          </span>
        )}
        {visualTotal > 0 && (
          <div
            className="progress"
            role="img"
            aria-label={`${doneCount} of ${visualTotal} visual lessons done`}
          >
            <span className="bar">
              <i style={{ width: `${(doneCount / visualTotal) * 100}%` }} />
            </span>
            <small>
              {doneCount} of {visualTotal} done
            </small>
          </div>
        )}
      </header>
      <div className={navOpen ? "layout" : "layout nav-off"}>
        <nav aria-label="Lessons" id="lesson-list" hidden={!navOpen}>
          {rows === null && <LessonListSkeleton />}
          {rows?.map((l) => {
            const note = l.open && l.hasVisual ? "" : why(l);
            const closed = !l.open || !l.hasVisual;
            return (
              <button
                type="button"
                key={l.number}
                className={`lesson${l.state === "done" ? " is-done" : ""}`}
                aria-current={l.number === current ? "page" : undefined}
                aria-label={
                  lockNote(l)
                    ? `${l.title.replace(/^Lesson \d+:\s*/, "")}. ${lockNote(l)}`
                    : undefined
                }
                title={lockNote(l)}
                disabled={closed}
                onClick={() => choose(l.number)}
              >
                <span className="num">
                  {l.state === "done" ? (
                    <Check size={14} strokeWidth={3} aria-hidden />
                  ) : l.reason === "locked" ? (
                    <Lock size={13} aria-hidden />
                  ) : (
                    l.number
                  )}
                </span>
                <span className="name">
                  {l.title.replace(/^Lesson \d+:\s*/, "")}
                  {note && <small>{note}</small>}
                </span>
              </button>
            );
          })}
          {rows?.some((l) => l.reason === "locked") && (
            <p className="legend">
              <Lock size={12} aria-hidden /> Lessons open in order. Finish a
              quiz to open the next one.
            </p>
          )}
        </nav>
        {navOpen && <div className="scrim" aria-hidden onClick={toggleNav} />}
        <section className="content">
          {!blocked &&
            !opened &&
            (loading || rows === null || current !== null) && (
              <LessonSkeleton />
            )}
          {blocked && (
            <div className="card" role="alert">
              <p>{blocked.message}</p>
              {blocked.reason === "paid" && (
                <a href="/pricing">See the plans</a>
              )}
              {blocked.reason === "locked" && (
                <p className="muted">
                  Finish the quiz of the earlier lessons to open this one.
                </p>
              )}
            </div>
          )}
          {opened && (
            <>
              <VisualPlayer
                key={`${opened.course}-${opened.lesson}`}
                visual={opened.visual}
                category={opened.category}
                lessonKey={`${opened.course}-${opened.lesson}`}
                saved={opened.result}
                onFinish={finish}
                start={opened.position}
                onStep={onStep}
                followStep={embedded ? followStep : null}
                next={embedded ? null : next}
              />
              {!embedded && (
                <NextStep
                  category={opened.category}
                  courseTitle={title || undefined}
                />
              )}
            </>
          )}
          {!loading && !blocked && !opened && rows && current === null && (
            <p className="muted">
              No visual lessons are open for this course yet. You can learn it
              with your <a href="/dashboard#connect">AI teacher</a>, or{" "}
              <a href="/pricing">see the plans</a>.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
