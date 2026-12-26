// /study?plan=<plan>[&by=<buyer email>]: the live group-study room of a team plan.
// Left: the video call (our own, browser to browser, see mesh.ts; no outside service or login). Right: the course lesson. One person leads; everyone else's
// lesson follows the leader's lesson and step. The server only hands the room name to the buyer and the members they
// added, and the leader's place is just numbers: each person still opens the lesson through the normal access check.
// Nobody types a name here: it comes from the Google account (the server sends it as `me`). A meeting already has
// its course, so there is no course to pick, and whoever made the meeting starts leading it by themselves.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type Meeting,
  type StudySession,
  getMeeting,
  getStatus,
  getStudyRoom,
  getStudyState,
  leadStudy,
  stopLeadingStudy,
} from "../../lib/api";
import { studyFromSearch } from "../shop/routes";
import VisualPage from "../visual/VisualPage";
import StudyCall from "./StudyCall";
import { createAsker } from "./asker";
import { readMark, useShowMark, type Mark } from "./mark";
import { StudyRoomSkeleton } from "../../components/Skeleton";
import { JOIN_EARLY_MS, clock, whenText } from "../../lib/countdown";

const POLL_MS = 5_000; // how often the page asks what the leader is doing
const PING_GAP_MS = 2_000; // pings never make it ask more often than this (the server allows 40 a minute)
const BEAT_MS = 12_000; // how often the leader says "still here" (the server allows 45 s of silence)

type Option = { id: string; title: string };

export default function StudyPage() {
  const target = studyFromSearch(window.location.search);
  const plan = target?.plan ?? "";
  const by = target?.by ?? null;
  const [planName, setPlanName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The person's own Google name, sent by the server. It is never typed in.
  const [name, setName] = useState("");
  const [joined, setJoined] = useState(false);
  // True once the server has answered "what is the leader doing" at least once (so we never lead over someone).
  const [stateKnown, setStateKnown] = useState(false);
  const autoLed = useRef(false); // the host's automatic "lead" runs once; after "Stop leading" it stays stopped
  const [courses, setCourses] = useState<Option[]>([]);
  const [pick, setPick] = useState("");
  const [sess, setSess] = useState<StudySession>({ live: false });
  const [following, setFollowing] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  // A meeting from the dashboard's Group study tab (the link people share): what it is, and the server's clock.
  const meetingId = target?.meeting ?? null;
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [offset, setOffset] = useState(0);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!target) return;
    if (meetingId) {
      // The meeting's own page: its name is the title, and before it opens the page waits (see below).
      getMeeting(meetingId)
        .then((r) => {
          setOffset(r.now - Date.now());
          setMeeting(r.meeting);
          setName(r.me.name);
          setPlanName(r.meeting.title);
        })
        .catch((e: Error) => setError(e.message));
    } else {
      getStudyRoom(target.plan, target.by)
        .then((r) => {
          setName(r.me.name);
          setPlanName(r.planName);
        })
        .catch((e: Error) => setError(e.message));
    }
    getStatus()
      .then((s) => {
        const open = s.courses
          .filter((c) => c.enrolled && c.visualCount > 0)
          .map((c) => ({ id: c.id, title: c.title }));
        setCourses(open);
        setPick((p) => p || open[0]?.id || "");
      })
      .catch(() => undefined); // the meeting still works; only "lead a lesson" has nothing to pick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A meeting already has its course, so that is what gets led. Only an old team-plan room (no meeting) still picks one.
  const leadCourse = meeting?.course.id ?? pick;
  // Leading needs the course on this person's own account (the lesson opens through the normal access check).
  const canLead = courses.some((x) => x.id === leadCourse);
  // Before the waiting room opens, count down (once a second) and let the page open by itself.
  const waitMs = meeting
    ? meeting.startsAt - JOIN_EARLY_MS - (Date.now() + offset)
    : 0;
  useEffect(() => {
    if (waitMs <= 0) return;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [waitMs > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const leading = sess.live && sess.mine;
  const place = useRef({ lesson: 0, step: 1 }); // what this person's lesson shows now
  const latest = useRef({ leading, course: "", name: "" });
  latest.current = {
    leading,
    course: sess.live ? sess.course : leadCourse,
    name: name.trim() || "Learner",
  };

  // The call's direct connection carries a "changed" ping (mesh.ts), so followers need not wait for the next poll.
  const pinger = useRef<() => void>(() => {}); // set by StudyCall
  const asker = useRef<ReturnType<typeof createAsker>>();
  const onPing = useCallback(() => asker.current?.ping(), []);

  // The leader's selected text: the leader sends it over the call, followers see it highlighted.
  const marker = useRef<(mark: Mark | null) => void>(() => {}); // set by StudyCall
  const [mark, setMark] = useState<Mark | null>(null);
  const lessonBox = useRef<HTMLDivElement>(null);
  const iLead = sess.live && sess.mine;
  useEffect(() => {
    if (!iLead) return;
    let wait: ReturnType<typeof setTimeout>;
    const changed = () => {
      clearTimeout(wait);
      wait = setTimeout(() => {
        if (lessonBox.current) marker.current(readMark(lessonBox.current));
      }, 200);
    };
    document.addEventListener("selectionchange", changed);
    return () => {
      clearTimeout(wait);
      document.removeEventListener("selectionchange", changed);
      // The newest function is wanted here (StudyCall fills the ref).
      // eslint-disable-next-line react-hooks/exhaustive-deps
      marker.current(null);
    };
  }, [iLead]);
  useShowMark(lessonBox, sess.live && !sess.mine && following ? mark : null);

  // Ask what the leader is doing, every few seconds while the tab is in front.
  useEffect(() => {
    if (!joined) return;
    let latestAsk = 0;
    const ask = () => {
      if (document.hidden) return;
      const mine = ++latestAsk;
      getStudyState(plan, by)
        .then((r) => {
          // A slow older answer must not put the lesson back to an earlier step.
          if (mine !== latestAsk) return;
          setSess(r.session);
          setStateKnown(true);
        })
        .catch(() => undefined); // a missed answer is fine: the next one comes in a few seconds
    };
    const a = createAsker(ask, POLL_MS, PING_GAP_MS);
    asker.current = a;
    a.start();
    return () => {
      latestAsk++;
      a.stop();
    };
  }, [joined, plan, by]);

  // Tell the server where the leader is. One request for a burst of clicks.
  const send = useCallback(() => {
    const l = latest.current;
    if (!l.leading || !l.course) return;
    leadStudy(plan, by, {
      name: l.name,
      course: l.course,
      lesson: place.current.lesson,
      step: place.current.step,
    })
      .then((r) => {
        setSess(r.session);
        pinger.current(); // saved: now the others can ask for it
      })
      .catch((e: Error) => {
        setNote(e.message);
        getStudyState(plan, by)
          .then((r) => setSess(r.session))
          .catch(() => undefined);
      });
  }, [plan, by]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const onPlace = useCallback(
    (lesson: number, step: number) => {
      place.current = { lesson, step };
      if (!latest.current.leading) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(send, 300);
    },
    [send],
  );
  useEffect(() => {
    if (!leading) return;
    const t = setInterval(send, BEAT_MS);
    return () => clearInterval(t);
  }, [leading, send]);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function lead() {
    setNote(null);
    if (!leadCourse) return;
    try {
      const r = await leadStudy(plan, by, {
        name: name.trim() || "Learner",
        course: leadCourse,
        lesson: 0,
        step: 1,
      });
      place.current = { lesson: 0, step: 1 };
      setSess(r.session);
      pinger.current();
    } catch (e) {
      setNote((e as Error).message);
    }
  }
  // The person who made the meeting leads it as soon as they are in: nothing to press. It happens once, and only when
  // nobody else is leading (the server also refuses a second leader). "Stop leading" is respected afterwards.
  useEffect(() => {
    if (!meeting?.mine || !joined || !stateKnown || sess.live) return;
    if (autoLed.current || !canLead) return;
    autoLed.current = true;
    void lead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meeting, joined, stateKnown, sess.live, canLead]);

  async function stop() {
    clearTimeout(timer.current);
    try {
      setSess((await stopLeadingStudy(plan, by)).session);
      pinger.current();
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  if (!target)
    return (
      <main className="center">
        <h2>Group study</h2>
        <p className="muted">Open it from your dashboard.</p>
        <a className="primary" href="/dashboard">
          Go to my courses
        </a>
      </main>
    );
  if (error)
    return (
      <main className="center">
        <h2>Group study</h2>
        <p className="error" role="alert">
          {error}
        </p>
        <a className="secondary" href="/dashboard">
          Back
        </a>
      </main>
    );
  if (planName === null) return <StudyRoomSkeleton />;

  const display = name.trim() || "Learner";

  if (meeting && waitMs > 0)
    return (
      <main className="study">
        <h1>Group study · {planName}</h1>
        <section className="card" role="timer" aria-live="off">
          <p className="muted">
            {meeting.course.title} ·{" "}
            {whenText(meeting.startsAt, Date.now() + offset)}
          </p>
          <p className="gs-wait">
            Opens in <b>{clock(waitMs)}</b>
          </p>
          <p className="muted small">
            The meeting opens 10 minutes before the start. Keep this page open:
            it lets you in by itself.
          </p>
          <a className="secondary" href="/dashboard#study">
            Back to my meetings
          </a>
        </section>
      </main>
    );

  if (!joined)
    return (
      <main className="study">
        <h1>Group study · {planName}</h1>
        <section className="card">
          <p className="muted">
            {meeting ? `${meeting.course.title}. ` : ""}A free live video room
            for everyone on this team plan, with the course lesson right beside
            it. One person leads and the others follow every step, so you all
            learn the same thing together. Camera, microphone and screen sharing
            are included, for up to 6 people at once. Only people on the plan
            can join, with the login you already have here: nothing else to sign
            in to.
          </p>
          <form
            className="actions left"
            onSubmit={(e) => {
              e.preventDefault();
              setJoined(true);
            }}
          >
            <button className="primary" type="submit">
              Join the meeting
            </button>
          </form>
          <p className="muted small">
            You will join as <strong>{display}</strong>, the name on your Google
            account.
          </p>
          <p className="muted small">
            Your browser will ask to use the camera and microphone. Allow it so
            the others can see and hear you.
          </p>
        </section>
      </main>
    );

  // What the lesson column shows.
  const course = sess.live ? sess.course : "";
  const follower = sess.live && !sess.mine;
  const followsNow = follower && following;
  return (
    <main className="study wide">
      <h1>Group study · {planName}</h1>
      <div className="study-room">
        <section className="study-call" aria-label="Meeting">
          <StudyCall
            plan={plan}
            by={by}
            name={display}
            pinger={pinger}
            onPing={onPing}
            marker={marker}
            onMark={setMark}
          />
        </section>
        <section className="study-lesson" aria-label="Lesson">
          <div className="study-bar" role="status">
            {sess.live && sess.mine && (
              <>
                <span>
                  <strong>You are leading.</strong> Everyone follows your lesson
                  and step.
                </span>
                <button type="button" className="small-btn" onClick={stop}>
                  Stop leading
                </button>
              </>
            )}
            {follower && (
              <>
                <span>
                  <strong>{sess.hostName || "Someone"}</strong> is leading.
                </span>
                <label className="study-follow">
                  <input
                    type="checkbox"
                    checked={following}
                    onChange={(e) => setFollowing(e.target.checked)}
                  />{" "}
                  Follow along
                </label>
              </>
            )}
            {!sess.live && (
              <span className="muted">
                {meeting
                  ? meeting.mine
                    ? autoLed.current
                      ? "Nobody is leading right now."
                      : "Starting your lesson…"
                    : `Waiting for ${meeting.creator.name} to start the lesson.`
                  : "Nobody is leading a lesson yet. Pick a course and lead, and everyone on the team will follow your steps."}
              </span>
            )}
            {!sess.live && !meeting && (
              <div className="study-lead">
                {courses.length ? (
                  <>
                    <select
                      aria-label="Course to lead"
                      value={pick}
                      onChange={(e) => setPick(e.target.value)}
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                    <button className="primary" type="button" onClick={lead}>
                      Lead the lesson
                    </button>
                  </>
                ) : (
                  <span className="muted small">
                    None of your courses has visual lessons to lead yet.
                  </span>
                )}
              </div>
            )}
            {!sess.live &&
              meeting &&
              canLead &&
              (!meeting.mine || autoLed.current) && (
                <div className="study-lead">
                  <button className="primary" type="button" onClick={lead}>
                    Lead the lesson
                  </button>
                </div>
              )}
          </div>
          {note && (
            <p className="error small" role="alert">
              {note}
            </p>
          )}

          <div ref={lessonBox}>
            {sess.live && course && (
              <VisualPage
                key={`${course}:${sess.mine ? "lead" : "follow"}`}
                embedded
                courseProp={course}
                lessonProp={followsNow ? sess.lesson : null}
                followStep={followsNow ? sess.step : null}
                onPlace={sess.mine ? onPlace : undefined}
              />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
