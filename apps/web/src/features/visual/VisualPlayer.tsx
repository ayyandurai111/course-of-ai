import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { firstTryScore, quizFinished } from "./layout";
import IsoDiagram from "./IsoDiagram";
import Storyboard from "./Storyboard";
import SketchView from "./SketchView";
import MlStage from "./MlStage";
import type { Section, Visual } from "./types";

type Props = {
  visual: Visual;
  /** The course category. Only "professional" lessons draw the storyboard instead of the 3D diagram. */
  category?: string;
  /** The lesson (course and number), so the people in the storyboard keep their faces. */
  lessonKey?: string;
  /** The learner's best result so far, shown next to the quiz. */
  saved?: { score: number; total: number } | null;
  /** Called once, when every question has been answered right. `score` = right on the first try. */
  onFinish?: (score: number) => void;
  /** Where the learner stopped last time (steps count from 1). */
  start?: { step: number; reached: number } | null;
  /** Called with the step on screen and the furthest step seen, so the page can save the place. */
  onStep?: (step: number, reached: number) => void;
  /** Group study: the step the leader is on (counts from 1). The player moves there whenever it changes. */
  followStep?: number | null;
  /**
   * What comes after this lesson, shown under the quiz once it is complete. "open": the next lesson can be opened.
   * "pending": it opens as soon as the result is saved. "paid": the free lessons end here.
   */
  next?: { state: "open" | "pending" | "paid"; onOpen: () => void } | null;
};

const AUTOPLAY_MS = 5500;

// One block of "Go deeper": a heading, an optional sentence, an optional list.
function Topic({ m }: { m: Section }) {
  const List = m.ordered ? "ol" : "ul";
  return (
    <section className="topic">
      <h3>{m.h}</h3>
      {m.p && <p>{m.p}</p>}
      {m.li && (
        <List className={m.ordered ? "steps-list" : undefined}>
          {m.li.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </List>
      )}
      {m.code && (
        <pre className="eg" tabIndex={0}>
          <code>{m.code}</code>
        </pre>
      )}
      {m.after && <p>{m.after}</p>}
    </section>
  );
}

export default function VisualPlayer({
  visual: L,
  category,
  lessonKey,
  saved,
  onFinish,
  start,
  onStep,
  followStep,
  next,
}: Props) {
  const clamp = (step: number) =>
    Math.max(0, Math.min(L.S.length - 1, step - 1));
  const [i, setI] = useState(() => clamp(start?.step ?? 1));
  // "Go deeper" starts closed on a phone (short screen) and open on a wider screen.
  const [moreOpen, setMoreOpen] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia("(max-width: 720px)").matches,
  );
  const [replay, setReplay] = useState(0);
  const [play, setPlay] = useState(false);
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [firstPick, setFirstPick] = useState<Record<number, number>>({});
  const [solved, setSolved] = useState<Set<number>>(new Set());
  const [reached, setReached] = useState(() => clamp(start?.reached ?? 1)); // furthest step the learner has seen; the quiz opens at the last one
  const reported = useRef(false);
  const lab = useRef<HTMLElement>(null);
  const rail = useRef<HTMLOListElement>(null);
  const s = L.S[i]!;
  const prev = i > 0 ? L.S[i - 1]! : null;
  const total = L.S.length;
  const last = i === total - 1;
  const quizOpen = reached === total - 1;
  // The storyboard replaces the 3D diagram for the Professional category, when the lesson has its panels.
  // A lesson with a sticky-note sketch (`sk`) shows that instead; the storyboard stays for Professional lessons without one.
  const sketch = category === "professional" && !!L.sk;
  const storyboard =
    category === "professional" && !sketch && L.S.every((x) => x.sb);
  // The machine-learning category draws the picture of each step (points, curves, tables) when every step has one.
  const ml = category === "ml-dl-engineer" && L.S.every((x) => x.viz);
  const hasDeep = L.S.some((x) => x.deep && x.deep.length > 0);
  // Show the options in a random order. Each keeps its original index, so scoring does not change.
  const order = useMemo(
    () =>
      L.Q.map((q) =>
        q.o
          .map((_, j) => ({ j, r: Math.random() }))
          .sort((a, b) => a.r - b.r)
          .map((x) => x.j),
      ),
    [L],
  );

  const go = useCallback(
    (n: number) => {
      const k = Math.max(0, Math.min(total - 1, n));
      setI(k);
      setReached((r) => Math.max(r, k));
    },
    [total],
  );

  // The Next/Previous buttons under "Go deeper" also bring the diagram back into view.
  const goAndShow = (n: number) => {
    go(n);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lab.current?.scrollIntoView({
      behavior: still ? "auto" : "smooth",
      block: "nearest",
    });
  };

  // Group study: move to the step the leader is on (also when this lesson has just opened).
  useEffect(() => {
    if (followStep) go(clamp(followStep));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followStep, go]);

  // Also on the first show: opening a lesson makes it the one to continue with.
  useEffect(() => {
    onStep?.(i + 1, reached + 1);
  }, [i, reached, onStep]);

  // Keep the current step visible inside the step rail (it scrolls sideways when there are many steps).
  useEffect(() => {
    const r = rail.current;
    const b = r?.querySelector<HTMLElement>("[aria-current='step']");
    if (!r || !b) return;
    const rr = r.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    const left = r.scrollLeft + (br.left - rr.left) - (rr.width - br.width) / 2;
    r.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [i]);

  useEffect(() => {
    if (!play) return;
    if (last) {
      setPlay(false);
      return;
    }
    const t = setTimeout(() => go(i + 1), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [play, i, last, go]);

  useEffect(() => {
    if (!quizFinished(L.Q, solved) || reported.current) return;
    reported.current = true;
    onFinish?.(firstTryScore(L.Q, firstPick));
  }, [L.Q, solved, firstPick, onFinish]);

  const pick = (k: number, j: number) => {
    setPicks((p) => ({ ...p, [k]: j }));
    setFirstPick((p) => (k in p ? p : { ...p, [k]: j }));
    if (j === L.Q[k]!.ok) setSolved((p) => new Set(p).add(k));
  };

  // Arrow keys move between steps while focus is inside the lab (not while typing or in the quiz).
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") go(i + 1);
    else if (e.key === "ArrowLeft") go(i - 1);
    else return;
    e.preventDefault();
  };

  const answered = Object.keys(picks).length;
  const finished = quizFinished(L.Q, solved);
  // A lesson completed on an earlier visit counts too: the learner does not have to redo the quiz to move on.
  const complete = finished || (!!saved && saved.total > 0);

  return (
    <article className="player">
      <header className="lead">
        <h1>{L.t}</h1>
        <p className="sub">{L.sub}</p>
        <ul className="facts" aria-label="About this lesson">
          <li>
            <Clock size={15} aria-hidden /> {L.min} min
          </li>
          <li>
            <Layers size={15} aria-hidden /> {total} steps
          </li>
          <li>
            <ListChecks size={15} aria-hidden /> {L.Q.length} questions
          </li>
        </ul>
        <ul className="learn" aria-label="What you will learn">
          {L.learn.map((x) => (
            <li key={x}>
              <Check size={16} strokeWidth={2.5} aria-hidden />
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </header>

      <div className="work">
        <section
          className="lab"
          aria-label={
            sketch
              ? "Sketch"
              : ml
                ? "Picture of the step"
                : storyboard
                  ? "Storyboard"
                  : "Interactive diagram"
          }
          onKeyDown={keys}
          ref={lab}
        >
          <div
            className="state"
            role="group"
            aria-label="Where things stand now"
          >
            {L.ml.map((m, k) => {
              const changed = prev ? prev.m[k] !== s.m[k] : false;
              return (
                <div className={changed ? "cell changed" : "cell"} key={m}>
                  <small>{m}</small>
                  <b key={s.m[k]}>{s.m[k]}</b>
                </div>
              );
            })}
          </div>
          <div
            className={
              sketch
                ? "stage sk-stage"
                : ml
                  ? "stage ml-stage"
                  : storyboard
                    ? "stage sb-stage"
                    : "stage"
            }
          >
            {sketch ? (
              <SketchView L={L} i={i} run={`${i}-${replay}`} />
            ) : ml ? (
              <MlStage viz={s.viz!} title={s.t} run={`${i}-${replay}`} />
            ) : storyboard ? (
              <Storyboard
                L={L}
                i={i}
                run={`${i}-${replay}`}
                seed={lessonKey ?? L.t}
              />
            ) : (
              <IsoDiagram L={L} i={i} run={`${i}-${replay}`} />
            )}
          </div>
          <ol className="rail" aria-label="Steps" ref={rail}>
            {L.S.map((st, k) => (
              <li key={k} className={k < i ? "done" : k === i ? "now" : ""}>
                <button
                  type="button"
                  aria-current={k === i ? "step" : undefined}
                  aria-label={`Step ${k + 1}: ${st.t}`}
                  title={st.t}
                  onClick={() => go(k)}
                >
                  <span className="dot" aria-hidden>
                    {k < i ? <Check size={13} strokeWidth={3} /> : k + 1}
                  </span>
                  <span className="cap" aria-hidden>
                    {st.t}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="step" aria-live="polite">
            <div className="say">
              <small>
                Step {i + 1} of {total}
              </small>
              <h2>{s.t}</h2>
              <p>{s.p}</p>
              <div className="controls">
                <button
                  type="button"
                  aria-label="Back"
                  disabled={i === 0}
                  onClick={() => go(i - 1)}
                >
                  <ChevronLeft size={16} aria-hidden /> Back
                </button>
                <button
                  type="button"
                  aria-label="Replay"
                  onClick={() => setReplay(replay + 1)}
                >
                  <RotateCcw size={15} aria-hidden /> Replay
                </button>
                <button
                  type="button"
                  aria-label={play ? "Pause" : "Play"}
                  onClick={() => setPlay(!play)}
                >
                  {play ? (
                    <Pause size={15} aria-hidden />
                  ) : (
                    <Play size={15} aria-hidden />
                  )}{" "}
                  {play ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  className="primary"
                  aria-label="Next"
                  disabled={last}
                  onClick={() => go(i + 1)}
                >
                  Next <ChevronRight size={16} aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </section>

        {(s.d || (s.deep && s.deep.length > 0)) && (
          <section
            className="deeper"
            aria-label={`Go deeper: step ${i + 1}`}
            key={`deeper-${i}`}
          >
            <div className="reader">
              <header>
                <span className="eyebrow">
                  Go deeper <i aria-hidden>·</i> Step {i + 1} of {total}
                </span>
                <h2>{s.t}</h2>
                {s.d && <p className="lede">{s.d}</p>}
              </header>
              {s.deep && s.deep.length > 0 && (
                <div className="topics">
                  {s.deep.map((m) => (
                    <Topic key={m.h} m={m} />
                  ))}
                </div>
              )}
            </div>
            <footer>
              <button
                type="button"
                disabled={i === 0}
                onClick={() => goAndShow(i - 1)}
              >
                <ChevronLeft size={16} aria-hidden />
                <span>
                  <small>Previous step</small>
                  <b>{prev ? prev.t : "\u00a0"}</b>
                </span>
              </button>
              <button
                type="button"
                className="next-step"
                disabled={last}
                onClick={() => goAndShow(i + 1)}
              >
                <span>
                  <small>Next step</small>
                  <b>{L.S[i + 1] ? L.S[i + 1]!.t : "\u00a0"}</b>
                </span>
                <ChevronRight size={16} aria-hidden />
              </button>
            </footer>
          </section>
        )}
      </div>

      {!hasDeep && L.more && L.more.length > 0 && (
        <details
          className="more"
          aria-label="Go deeper"
          open={moreOpen}
          onToggle={(e) => setMoreOpen(e.currentTarget.open)}
        >
          <summary>
            <h2>Go deeper</h2>
            <ChevronDown aria-hidden="true" size={20} />
          </summary>
          <div className="topics">
            {L.more.map((m) => (
              <Topic key={m.h} m={m} />
            ))}
          </div>
        </details>
      )}

      {quizOpen && (
        <section className="quiz" aria-label="Check yourself">
          <div className="quiz-head">
            <h2>Check yourself</h2>
            <span className="tally" aria-live="polite">
              {solved.size} of {L.Q.length} answered right
            </span>
          </div>
          {saved && saved.total > 0 && (
            <p className="muted">
              Your best: {saved.score} of {saved.total} right the first time.
            </p>
          )}
          {L.Q.map((q, k) => (
            <div className="card" key={k}>
              <h3>
                <span className="qn" aria-hidden>
                  {k + 1}
                </span>
                {q.q}
              </h3>
              <div className="options">
                {order[k]!.map((j, pos) => {
                  const chosen = picks[k] === j;
                  const state = chosen ? (j === q.ok ? "right" : "wrong") : "";
                  return (
                    <button
                      type="button"
                      key={j}
                      className={state}
                      aria-pressed={chosen}
                      disabled={solved.has(k)}
                      onClick={() => pick(k, j)}
                    >
                      <span className="letter" aria-hidden>
                        {String.fromCharCode(65 + pos)}
                      </span>
                      {q.o[j]}
                    </button>
                  );
                })}
              </div>
              {k in picks && (
                <p className={picks[k] === q.ok ? "ok" : "no"} role="status">
                  {picks[k] === q.ok ? q.why : "Not quite. Try again."}
                </p>
              )}
            </div>
          ))}
          {finished ? (
            <p className="ok done" role="status">
              Done: {firstTryScore(L.Q, firstPick)} of {L.Q.length} right the
              first time.
            </p>
          ) : (
            answered === 0 && (
              <p className="muted">Pick one answer for each question.</p>
            )
          )}
          {complete && next && (
            <div className="up-next">
              {next.state === "paid" && (
                <div className="upsell" role="status">
                  <h3>You’ve completed the free lessons</h3>
                  <p>
                    Choose a plan to continue with the rest of this course. View
                    the available plans and buy the one that suits you.
                  </p>
                </div>
              )}
              <div className="up-next-acts">
                {next.state === "paid" && (
                  <a className="see-plans" href="/pricing">
                    See plans and buy
                  </a>
                )}
                <button
                  type="button"
                  className="primary"
                  disabled={next.state !== "open"}
                  onClick={next.onOpen}
                >
                  Next lesson <ArrowRight size={16} aria-hidden />
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </article>
  );
}
