import { useEffect, useState } from "react";
import AuthForm from "../auth/AuthForm";
import CourseThumb from "../../components/CourseThumb";
import PriceTag from "../../components/PriceTag";
import { CatalogSkeleton } from "../../components/Skeleton";
import { Mark, ScrollText } from "../../components/motion";
import { getPublicCourses } from "../../lib/api";
import type { PublicCourse } from "../../lib/api";
import { ago } from "../../lib/ago";

const PROBLEMS = [
  {
    icon: "📚",
    title: "Books are written for everyone, so they fit no one",
    text: "Same examples, same pace, same level for every reader. Fast moving AI topics are out of date by the time the book is printed.",
  },
  {
    icon: "🎬",
    title: "Videos are easy to watch and easy to forget",
    text: "You copy along, it works, and you feel clever. Then you try alone and nothing sticks. That is tutorial hell.",
  },
  {
    icon: "🙋",
    title: "Nobody to ask when you are stuck",
    text: "A forum answer takes a day, if it comes. One confusing step and many learners simply stop.",
  },
  {
    icon: "🏁",
    title: "You finish with notes, not something you built",
    text: "A certificate does not run. Most courses end with a toy example that has nothing to do with your own goals.",
  },
];

const FEATURES = [
  {
    icon: "🧑‍🏫",
    title: "A teacher that is only yours",
    text: "It learns your goal and level, explains in plain words, goes at your speed, and answers every question at any hour. Ask in your own language too.",
  },
  {
    icon: "🛠️",
    title: "Your project, step by step",
    text: "Choose the agent you want to build. Each lesson adds one working piece, so you finish with your own project.",
  },
  {
    icon: "💻",
    title: "Real code on your computer",
    text: "You run it, break it, fix it. The teacher writes the code and explains every part, so you learn what happens and why.",
  },
  {
    icon: "🔌",
    title: "Lives inside the AI app you use",
    text: "Connect Claude, Cursor or any app that supports MCP in one click. No keys to copy, nothing new to learn.",
  },
  {
    icon: "📍",
    title: "Remembers where you stopped",
    text: "Close the app, come back next week, say “Continue my course” and pick up at the exact step.",
  },
  {
    icon: "🔓",
    title: "Lessons unlock in order",
    text: "Small steps, each one built on the last, so you never get lost or jump ahead without the basics.",
  },
];

const COMPARE: [string, string, string][] = [
  ["Pace", "Fixed for everyone", "Set by you"],
  ["Questions", "Wait for a forum reply", "Answered right away"],
  ["Practice", "Watch or read", "Run real code"],
  ["Stays current", "Out of date within months", "Updated as AI changes"],
  ["You finish with", "Notes and a certificate", "Your own working project"],
];

// The stages AI has moved through so far. Shown for the whole course, never lesson by lesson.
const ERAS = [
  { name: "Chatbots", text: "You ask, the model answers." },
  { name: "Tools and MCP", text: "Models start using your apps and data." },
  { name: "Agents", text: "Models plan, act and check their own work." },
  {
    name: "Skills and hooks",
    text: "Agents get reusable know-how and guardrails.",
  },
  {
    name: "What comes next",
    text: "We add it here as soon as it is real.",
    next: true,
  },
];

const WHATS_NEW = {
  new: "New lessons added",
  updated: "Lessons updated",
} as const;

const GOOD_FIT = [
  "You learn best by building something of your own.",
  "You want a teacher that goes at your pace, in your language.",
  "You want to keep up as AI changes.",
];
const NOT_IDEAL = [
  "You only want to watch videos or read.",
  "You want a fixed syllabus that never changes.",
  "You cannot connect an AI app that supports MCP.",
];
const YOU_NEED = [
  "A free account here.",
  "An AI app that supports MCP, such as Claude or Cursor.",
  "Python 3 on your computer (the first lesson checks this for you).",
];

const FAQ: [string, string][] = [
  [
    "Do I pay again when a course changes?",
    "No. Updates to a course you joined are included. Some courses are free and some are paid. The price is on each course.",
  ],
  [
    "What happens to a lesson I already finished?",
    "If it changes, it gets an “Updated” tag on your dashboard. Finish it again when you like. Nothing is taken away from you.",
  ],
  [
    "How will I know what is new?",
    "Your dashboard marks new and changed lessons with “New” and “Updated”. Only changes made after you joined are marked.",
  ],
  [
    "How often do courses change?",
    "Whenever AI moves enough to matter. The date on each course shows when it last changed.",
  ],
];

export default function Landing() {
  const [courses, setCourses] = useState<PublicCourse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dated = (courses ?? []).filter((c) => c.updated_at);
  const recent = [...dated]
    .sort((a, b) => (b.updated_at! > a.updated_at! ? 1 : -1))
    .slice(0, 3);

  useEffect(() => {
    getPublicCourses()
      .then(setCourses)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main>
      <section className="hero" id="top">
        <div className="hero-copy">
          <span className="tag">Lessons 1 and 2 are free</span>
          <h1>
            Build with AI. <Mark>Evolve with it.</Mark>
          </h1>
          <p className="lead">
            An AI teacher walks you through each course one small step at a
            time, inside the AI app you already use. Every lesson ends with
            working code on your own computer. You run it, break it, and learn
            from what happens.
          </p>
          <p className="lead evolving">
            Course of AI gives you the first two lessons of every course free to
            try. AI changes every few months, so these courses are never
            “finished”. They grow and change with it.
          </p>
          <figure
            className="transcript"
            aria-label="Example of a first message to your AI teacher"
          >
            <p className="line you">
              <span className="who-tag">You</span>
              <span>“Start my course.”</span>
            </p>
            <p className="line teacher">
              <span className="who-tag">Teacher</span>
              <span>What agent do you want to build?</span>
            </p>
          </figure>
          <div className="hero-actions">
            <a className="btn-teal" href="/login">
              Start free trial
            </a>
            <a className="btn-play" href="#how">
              <span aria-hidden="true">▶</span>
              How it works
            </a>
          </div>
        </div>
        <div className="hero-art">
          <span className="shape shape-green" aria-hidden="true" />
          <span className="shape shape-orange" aria-hidden="true" />
          <img
            className="hero-photo"
            src="/images/hero-learner.png"
            alt=""
            width="840"
            height="932"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
        </div>
      </section>

      <section className="manifesto">
        <span className="tag teal">The problem</span>
        <ScrollText
          text="You bought the book. You watched the videos. You nodded along. And when you opened an empty editor, you still did not know where to start. Learning by watching is not learning by doing."
          marks={["book", "videos", "empty", "doing."]}
        />
        <div className="facts">
          <div>
            <strong>~4%</strong>
            <span>
              of people who sign up for a massive open online course finish it
              (University of Pennsylvania study, via{" "}
              <a
                href="https://www.highereddive.com/news/mooc-completion-rate-just-4-study-says/202425/"
                target="_blank"
                rel="noreferrer"
              >
                Higher Ed Dive
              </a>
              ).
            </span>
          </div>
          <div>
            <strong>2σ</strong>
            <span>
              better results for students taught one-to-one than in a class, in
              Bloom’s 1984 research (
              <a
                href="https://en.wikipedia.org/wiki/Bloom%27s_2_sigma_problem"
                target="_blank"
                rel="noreferrer"
              >
                the “2 sigma problem”
              </a>
              ). A private tutor for everyone was never affordable. Until now.
            </span>
          </div>
        </div>
      </section>

      <section className="what" id="courses">
        <span className="tag">Our course</span>
        <h2>Courses</h2>
        {error && <p className="error">{error}</p>}
        {courses && courses.length === 0 && (
          <p className="muted">New courses are coming soon.</p>
        )}
        <div className="catalog">
          {!courses && !error && <CatalogSkeleton />}
          {(courses ?? []).map((c) => (
            <article className="card" key={c.id}>
              <a
                className="card-link"
                href={`/courses/${c.id}`}
                aria-label={c.title}
              >
                <CourseThumb courseId={c.id} title={c.title} />
                <h3>{c.title}</h3>
                <PriceTag cents={c.price_cents} currency={c.currency} />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="problems band-peach">
        <div className="center-head">
          <span className="tag">The problem</span>
          <h2>Why books and video courses let you down</h2>
        </div>
        <div className="problem-grid">
          {PROBLEMS.map((p, i) => (
            <div className="problem" key={p.title}>
              <h3>{p.title}</h3>
              <p className="muted">{p.text}</p>
              <span className="ghost-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="solution">
        <div className="why">
          <div className="why-art">
            <span className="why-arch" aria-hidden="true" />
            <img
              className="why-photo"
              src="/images/why-teacher.png"
              alt=""
              width="720"
              height="797"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          </div>
          <div className="why-copy">
            <span className="tag">Our way</span>
            <h2>
              A <span className="orange">personal AI teacher</span> and a
              project that is yours.
            </h2>
            <p className="lead">
              You do not follow someone else’s script. You tell the teacher what
              you want to build, and every lesson adds one real piece of it.
            </p>
            <a className="btn-teal" href="#start">
              Create your free account
            </a>
          </div>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature" key={f.title}>
              <h3>{f.title}</h3>
              <p className="muted">{f.text}</p>
            </div>
          ))}
        </div>
        <div className="compare">
          <div className="compare-row head">
            <span />
            <span>Books and videos</span>
            <span className="us">Course of AI</span>
          </div>
          {COMPARE.map(([what, old, ours]) => (
            <div className="compare-row" key={what}>
              <span className="what">{what}</span>
              <span className="old">{old}</span>
              <span className="us">{ours}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="living band-peach">
        <div className="center-head">
          <span className="tag teal">Always current</span>
          <h2>
            AI moves fast. <Mark>So do these courses.</Mark>
          </h2>
          <p className="lead">
            A course written once is out of date soon. Ours are edited and
            extended as AI moves from one stage to the next, and you always see
            what changed.
          </p>
        </div>
        <ol className="eras" aria-label="Stages AI has moved through">
          {ERAS.map((e) => (
            <li className={`era${e.next ? " next" : ""}`} key={e.name}>
              <strong>{e.name}</strong>
              <span className="muted">{e.text}</span>
            </li>
          ))}
        </ol>
        <div className="living-points">
          <div className="living-point">
            <h3>Always growing</h3>
            <p className="muted">
              New lessons are added when something important arrives.
            </p>
          </div>
          <div className="living-point">
            <h3>Edited as AI changes</h3>
            <p className="muted">
              Old lessons are fixed and refreshed, not left to go stale.
            </p>
          </div>
          <div className="living-point">
            <h3>You see what changed</h3>
            <p className="muted">
              “New” and “Updated” tags show you exactly where to look.
            </p>
          </div>
        </div>
        {recent.length > 0 && (
          <div className="whatsnew">
            <h3>What’s new</h3>
            <ul>
              {recent.map((c) => (
                <li key={c.id}>
                  <strong>{c.title}</strong>
                  <span>{WHATS_NEW[c.last_change ?? "updated"]}</span>
                  <span className="muted">{ago(c.updated_at)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="how" id="how">
        <div className="center-head">
          <span className="tag">How it works</span>
          <h2>Enroll, connect, learn</h2>
        </div>
        <ol className="steps">
          <li>
            <strong>Enroll</strong>
            <span>Create an account and enroll in the courses you want.</span>
          </li>
          <li>
            <strong>Connect</strong>
            <span>
              You get a course address. Add it to Claude or another AI app that
              supports MCP, sign in once, and click Allow. No keys to copy.
            </span>
          </li>
          <li>
            <strong>Learn</strong>
            <span>
              Say “Start my course.” Your AI teacher asks what agent you want to
              build, then builds it with you, lesson by lesson. You do not write
              code: your teacher writes it and explains every part.
            </span>
          </li>
        </ol>
      </section>

      <section className="faq" id="faq">
        <div className="faq-wrap">
          <div className="faq-intro">
            <span className="tag">Questions</span>
            <h2>Frequently asked Questions</h2>
          </div>
          <div className="faq-list">
            {FAQ.map(([q, a]) => (
              <details className="faq-item" key={q}>
                <summary>{q}</summary>
                <p className="muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="fit">
        <div className="center-head">
          <h2>Is this for you?</h2>
        </div>
        <div className="fit-grid">
          <div className="fit-box good">
            <h3>A good fit if</h3>
            <ul>
              {GOOD_FIT.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="fit-box">
            <h3>Not ideal if</h3>
            <ul>
              {NOT_IDEAL.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="fit-box">
            <h3>You will need</h3>
            <ul>
              {YOU_NEED.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="cta-band" id="start">
        <div className="cta">
          <h2>
            Stop watching. <span className="orange">Start building.</span>
          </h2>
          <p className="muted">
            A free account. Updates are included. Your first lesson takes about
            ten minutes.
          </p>
          <p className="muted small">Join once. Keep learning as AI evolves.</p>
          <AuthForm />
        </div>
      </div>

      <footer className="foot muted small">
        Lesson code runs on your own computer. Each course lists what you need
        to install.
      </footer>
    </main>
  );
}
