// The dashboard's "Group study" tab: make a meeting (name, course card, time, teammates), share its link, and see
// the meetings you are in as cards with a Join button and, until they start, a live countdown.
// The server decides everything that matters (who is on the team, who may join, when the room opens, see
// server/meetings.ts); this page only asks and shows.
import { useCallback, useEffect, useState } from "react";
import {
  createMeeting,
  deleteMeeting,
  getMeetingTeams,
  listMeetings,
} from "../../lib/api";
import type { CourseStatus, Meeting, MeetingTeam, Person } from "../../lib/api";
import CourseThumb from "../../components/CourseThumb";
import Icon from "../../components/Icon";
import {
  MeetingFormSkeleton,
  MeetingListSkeleton,
} from "../../components/Skeleton";
import { JOIN_EARLY_MS, clock, phaseOf, whenText } from "../../lib/countdown";
import { meetingLink } from "../shop/routes";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "?";

// A profile picture (a Google image), or the person's initials when there is none or it fails to load.
function Avatar({ person, size = 40 }: { person: Person; size?: number }) {
  const [broken, setBroken] = useState(false);
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {person.image && !broken ? (
        <img
          src={person.image}
          alt=""
          referrerPolicy="no-referrer"
          width={size}
          height={size}
          onError={() => setBroken(true)}
        />
      ) : (
        initials(person.name)
      )}
    </span>
  );
}

// Copies the meeting's link (the page says so when it worked; the address stays visible to copy by hand).
function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the link is shown on the page */
    }
  }
  return (
    <button type="button" className="small-btn" onClick={copy}>
      <Icon name={copied ? "check" : "copy"} />
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}

// ---- Create ---------------------------------------------------------------------------------------------------

type When = "now" | "30" | "60" | "tomorrow" | "pick";
const WHEN: { id: When; label: string }[] = [
  { id: "now", label: "Start now" },
  { id: "30", label: "In 30 min" },
  { id: "60", label: "In 1 hour" },
  { id: "tomorrow", label: "Tomorrow 9 AM" },
  { id: "pick", label: "Pick a time" },
];

// "2026-12-15T18:30" for a datetime-local box, in the viewer's own time zone.
const localInput = (t: number) => {
  const d = new Date(t - new Date(t).getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 16);
};

function startFor(when: When, picked: string, now: number): number | null {
  if (when === "now") return null;
  if (when === "30") return now + 30 * 60_000;
  if (when === "60") return now + 60 * 60_000;
  if (when === "tomorrow") {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return d.getTime();
  }
  const t = new Date(picked).getTime();
  return Number.isFinite(t) ? t : NaN;
}

function CreateMeeting({
  teams,
  courses,
  now,
  onCreated,
}: {
  teams: MeetingTeam[];
  courses: CourseStatus[];
  now: () => number;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [when, setWhen] = useState<When>("now");
  const [picked, setPicked] = useState("");
  const [teamIx, setTeamIx] = useState(0);
  const [members, setMembers] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [made, setMade] = useState<Meeting | null>(null);

  const team = teams[teamIx] ?? teams[0];
  const toggle = (id: string) =>
    setMembers((m) =>
      m.includes(id) ? m.filter((x) => x !== id) : [...m, id],
    );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setProblem(null);
    if (!title.trim()) return setProblem("Give the meeting a name.");
    if (!course) return setProblem("Pick a course.");
    const startsAt = startFor(when, picked, now());
    if (Number.isNaN(startsAt)) return setProblem("Pick a date and time.");
    setBusy(true);
    try {
      const r = await createMeeting({
        plan: team.plan,
        by: team.by,
        title: title.trim(),
        course,
        startsAt,
        members,
      });
      setMade(r.meeting);
      setTitle("");
      setMembers([]);
      onCreated();
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card gs-create" aria-labelledby="gs-create-h">
      <h2 id="gs-create-h">Create a meeting</h2>
      <form onSubmit={submit} noValidate>
        <label className="gs-label" htmlFor="gs-name">
          Meeting name
        </label>
        <input
          id="gs-name"
          maxLength={60}
          placeholder="e.g. Skills lesson, Friday revision"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <p className="gs-label" id="gs-course-h">
          Course
        </p>
        {courses.length === 0 ? (
          <p className="muted small">
            None of your courses has visual lessons to study together yet.
          </p>
        ) : (
          <div
            className="gs-courses"
            role="radiogroup"
            aria-labelledby="gs-course-h"
          >
            {courses.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={course === c.id}
                className={`gs-course${course === c.id ? " on" : ""}`}
                onClick={() => setCourse(c.id)}
              >
                <span className="gs-course-thumb">
                  <CourseThumb courseId={c.id} title={c.title} />
                </span>
                <span className="gs-course-title">{c.title}</span>
                {course === c.id && (
                  <span className="gs-tick" aria-hidden="true">
                    <Icon name="check" />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        <p className="gs-label" id="gs-when-h">
          When
        </p>
        <div className="gs-chips" role="radiogroup" aria-labelledby="gs-when-h">
          {WHEN.map((w) => (
            <button
              key={w.id}
              type="button"
              role="radio"
              aria-checked={when === w.id}
              className={`gs-chip${when === w.id ? " on" : ""}`}
              onClick={() => {
                setWhen(w.id);
                if (w.id === "pick" && !picked)
                  setPicked(localInput(now() + 60 * 60_000));
              }}
            >
              {w.label}
            </button>
          ))}
        </div>
        {when === "pick" && (
          <input
            type="datetime-local"
            aria-label="Meeting date and time"
            className="gs-when-input"
            min={localInput(now())}
            value={picked}
            onChange={(e) => setPicked(e.target.value)}
          />
        )}

        {teams.length > 1 && (
          <>
            <p className="gs-label" id="gs-team-h">
              Team plan
            </p>
            <div
              className="gs-chips"
              role="radiogroup"
              aria-labelledby="gs-team-h"
            >
              {teams.map((t, i) => (
                <button
                  key={`${t.plan}:${t.by ?? ""}`}
                  type="button"
                  role="radio"
                  aria-checked={i === teamIx}
                  className={`gs-chip${i === teamIx ? " on" : ""}`}
                  onClick={() => {
                    setTeamIx(i);
                    setMembers([]);
                  }}
                >
                  {t.planName}
                  {t.by ? ` · ${t.by}` : ""}
                </button>
              ))}
            </div>
          </>
        )}

        <p className="gs-label" id="gs-people-h">
          Members{" "}
          <span className="muted small">
            {members.length ? `· ${members.length} picked` : "· pick who joins"}
          </span>
        </p>
        {team.people.length === 0 ? (
          <p className="muted small">
            Nobody else from this team has signed in yet. The buyer adds people
            in <strong>Account</strong>; they show up here after they log in.
          </p>
        ) : (
          <div className="gs-people" role="group" aria-labelledby="gs-people-h">
            {team.people.map((p) => {
              const on = members.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  className={`gs-person${on ? " on" : ""}`}
                  onClick={() => toggle(p.id)}
                >
                  <Avatar person={p} />
                  <span className="gs-person-name">{p.name}</span>
                  {on && (
                    <span className="gs-tick" aria-hidden="true">
                      <Icon name="check" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {problem && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
        <div className="actions left">
          <button className="primary" type="submit" disabled={busy}>
            <Icon name="users" />
            {busy ? "Creating…" : "Create meeting"}
          </button>
        </div>
      </form>

      {made && (
        <div className="gs-made" role="status">
          <p>
            <strong>“{made.title}” is ready.</strong> Share this link with the
            people you picked. It opens only for them.
          </p>
          <div className="gs-link">
            <code>{`${window.location.origin}${meetingLink(made.id)}`}</code>
            <CopyLink
              link={`${window.location.origin}${meetingLink(made.id)}`}
            />
          </div>
        </div>
      )}
    </section>
  );
}

// ---- Meeting cards -------------------------------------------------------------------------------------------

function MeetingCard({
  m,
  now,
  onDeleted,
}: {
  m: Meeting;
  now: number;
  onDeleted: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const phase = phaseOf(m.startsAt, now);
  const href = meetingLink(m.id);
  const people = [m.creator, ...m.members];

  async function remove() {
    setBusy(true);
    setProblem(null);
    try {
      await deleteMeeting(m.id);
      onDeleted();
    } catch (e) {
      setProblem((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <article className={`meet-card ${phase}`}>
      <div className="meet-thumb">
        <CourseThumb courseId={m.course.id} title={m.course.title} />
        {phase === "live" && <span className="meet-live">● Live now</span>}
      </div>
      <div className="meet-body">
        <h3>{m.title}</h3>
        <p className="muted small">
          {m.course.title} · {whenText(m.startsAt, now)}
        </p>

        <p className="meet-timer" role="timer" aria-live="off">
          {phase === "live" ? (
            <>
              <Icon name="clock" />
              Running for <b>{clock(now - m.startsAt)}</b>
            </>
          ) : (
            <>
              <Icon name="clock" />
              Starts in <b>{clock(m.startsAt - now)}</b>
            </>
          )}
        </p>

        <ul className="meet-people" aria-label="People in this meeting">
          {people.map((p, i) => (
            <li key={p.id} title={p.name}>
              <Avatar person={p} size={30} />
              <span>{i === 0 ? `${p.name} (host)` : p.name}</span>
            </li>
          ))}
        </ul>

        <div className="actions left meet-actions">
          {phase === "later" ? (
            <button className="primary" type="button" disabled>
              Join meeting
            </button>
          ) : (
            <a className="primary" href={href}>
              Join meeting
            </a>
          )}
          <CopyLink link={`${window.location.origin}${href}`} />
          {m.canDelete &&
            (asking ? (
              <>
                <button
                  type="button"
                  className="small-btn"
                  disabled={busy}
                  onClick={remove}
                >
                  Yes, delete
                </button>
                <button
                  type="button"
                  className="small-btn"
                  disabled={busy}
                  onClick={() => setAsking(false)}
                >
                  Keep
                </button>
              </>
            ) : (
              <button
                type="button"
                className="small-btn"
                onClick={() => setAsking(true)}
              >
                Delete
              </button>
            ))}
        </div>
        {phase === "later" && (
          <p className="muted small">
            Joining opens {Math.round(JOIN_EARLY_MS / 60_000)} minutes before
            the start.
          </p>
        )}
        {problem && (
          <p className="error small" role="alert">
            {problem}
          </p>
        )}
      </div>
    </article>
  );
}

// ---- The tab -------------------------------------------------------------------------------------------------

export default function GroupStudy({ courses }: { courses: CourseStatus[] }) {
  const [teams, setTeams] = useState<MeetingTeam[] | null>(null);
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Server clock minus this device's clock: the countdown follows the server, not the phone's setting.
  const [offset, setOffset] = useState(0);
  const [, setTick] = useState(0);
  const now = useCallback(() => Date.now() + offset, [offset]);

  const reload = useCallback(
    () =>
      listMeetings()
        .then((r) => {
          setOffset(r.now - Date.now());
          setMeetings(r.meetings);
        })
        .catch((e: Error) => setError(e.message)),
    [],
  );
  useEffect(() => {
    getMeetingTeams()
      .then((r) => setTeams(r.teams))
      .catch((e: Error) => setError(e.message));
    void reload();
  }, [reload]);

  // One clock for every card: re-draw each second while there is a meeting to count down.
  const any = (meetings?.length ?? 0) > 0;
  useEffect(() => {
    if (!any) return;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [any]);
  // And ask again now and then, so a meeting a teammate made for you appears without a reload.
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) void reload();
    }, 30_000);
    return () => clearInterval(t);
  }, [reload]);

  const open = (meetings ?? []).filter((m) => now() < m.endsAt);
  const visual = courses.filter((c) => c.enrolled && c.visualCount > 0);
  const t = now();

  return (
    <>
      <h1>Group study</h1>
      <p className="muted dash-sub">
        Learn live with your team: make a meeting, pick the course and the
        people, and share the link.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {teams === null ? (
        !error && <MeetingFormSkeleton />
      ) : teams.length === 0 ? (
        <section className="card">
          <h2>Group study is for team plans</h2>
          <p className="muted">
            A team plan covers you and the people you add. Everyone on it can
            study live together, with the course lesson beside the video call.
          </p>
          <a className="primary" href="/pricing">
            <Icon name="users" />
            See team plans
          </a>
        </section>
      ) : (
        <CreateMeeting
          teams={teams}
          courses={visual}
          now={now}
          onCreated={() => void reload()}
        />
      )}

      <h2 className="gs-h">Meetings</h2>
      {meetings === null ? (
        !error && <MeetingListSkeleton />
      ) : open.length === 0 ? (
        <section className="card">
          <p className="muted">
            No meetings yet. The ones you make, and the ones you are picked for,
            show up here.
          </p>
        </section>
      ) : (
        <div className="meet-grid">
          {open.map((m) => (
            <MeetingCard
              key={m.id}
              m={m}
              now={t}
              onDeleted={() => void reload()}
            />
          ))}
        </div>
      )}
    </>
  );
}
