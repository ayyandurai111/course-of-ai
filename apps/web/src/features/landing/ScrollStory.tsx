// The landing page: Arun's story, told as the reader scrolls.
//
// One tall "track" holds a sticky, screen-sized "stage". Scrolling moves a clock (see storyEngine.ts) and every
// element below fades in and out on it. data-w="a,b,c,d" on an element means: fade in from story time a to b,
// stay until c, fade out by d. The story clock runs 0 to 22; storyTimeline.ts turns scroll distance into it.
//
// To change the page:
//  - words: landingContent.ts (and the scene text below)
//  - when something appears: its data-w here
//  - how much scrolling a scene gets: WO / WN in storyTimeline.ts
// Keep scenes in this order: later elements sit on top of earlier ones.
import { useEffect, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { StorySkeleton } from "../../components/Skeleton";
import AuthForm from "../auth/AuthForm";
import CourseThumb from "../../components/CourseThumb";
import type { PublicCourse } from "../../lib/api";
import { formatMoney } from "../../lib/money";
import {
  COMPARE,
  ERAS,
  FAQ,
  FEATURES,
  GOOD_FIT,
  NOT_IDEAL,
  YOU_NEED,
} from "./landingContent";
import { createStoryEngine } from "./storyEngine";
import type { StoryEngine } from "./storyEngine";
import { ANCHORS, progressAtStoryTime } from "./storyTimeline";
import type { AnchorName } from "./storyTimeline";

// The visitor's real price, already worked out for their country by the server (the same number the course page and checkout use).
const price = (c: PublicCourse) =>
  c.price_cents > 0 ? formatMoney(c.price_cents, c.currency) : "Free";

// How many real courses fit on the "Pick your path" scene.
const MAX_STAGE_COURSES = 4;

// "starts fading in at a (and is fully in 0.12 later), fades out between c and d"
const win = (a: number, c: number, d: number) =>
  `${+a.toFixed(2)},${+(a + 0.12).toFixed(2)},${c},${d}`;

// Four drifting clouds on the road scene: [parallax speed, left, top, width, height]
const CLOUDS: [string, string, string, string, string][] = [
  [".12", "14vw", "47svh", "24vw", "6svh"],
  [".2", "62vw", "56svh", "18vw", "5svh"],
  [".3", "105vw", "44svh", "26vw", "7svh"],
  [".16", "150vw", "54svh", "20vw", "5svh"],
];
// Signposts on the road: [x as % of the screen width]. One per era in ERAS.
const SIGN_X = [60, 92, 124, 156, 188];

const ANCHOR_NAMES = Object.keys(ANCHORS) as AnchorName[];

export default function ScrollStory({
  courses,
  error,
}: {
  courses: PublicCourse[] | null;
  error: string | null;
}) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<StoryEngine | null>(null);

  // The site header floats over the stage while this page is open (see story.css).
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add("story-on");
    return () => html.classList.remove("story-on", "story-dark");
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const e = createStoryEngine(el, {
      // A link like /#how must land on its scene, not on the first one.
      beforeFirstFrame() {
        const id = window.location.hash.slice(1);
        const target = ANCHOR_NAMES.includes(id as AnchorName)
          ? document.getElementById(id)
          : null;
        if (target)
          window.scrollTo({
            top: target.getBoundingClientRect().top + window.scrollY,
            behavior: "instant" as ScrollBehavior,
          });
      },
    });
    engine.current = e;
    return () => {
      e.destroy();
      engine.current = null;
    };
  }, []);

  // The course cards arrive after the first paint: tell the engine so it animates them too.
  useEffect(() => {
    engine.current?.collect();
  }, [courses, error]);

  const goTo = (name: AnchorName) => (ev: React.MouseEvent) => {
    if (!engine.current) return; // the link's own #anchor still works
    ev.preventDefault();
    engine.current.goTo(name);
  };

  const shown = (courses ?? []).slice(0, MAX_STAGE_COURSES);

  return (
    <div className="story" ref={root}>
      <StorySkeleton loader />

      <div className="st-track" data-st="track">
        {/* Where the header links (/#courses, /#how, /#faq) and the "Start free" buttons land. */}
        {ANCHOR_NAMES.map((name) => (
          <span
            key={name}
            id={name}
            className="st-anchor"
            style={
              { "--p": progressAtStoryTime(ANCHORS[name]) } as CSSProperties
            }
          />
        ))}

        <div className="st-stage" data-st="stage">
          <div className="st-orb" data-st="orb" aria-hidden="true">
            <i className="st-h" />
          </div>

          {/* 01 — Arun walks to his desk and sits down: a frame sequence drawn on a canvas */}
          <canvas
            className="st-act st-hv"
            data-st="hero"
            data-act=""
            data-fx="hv"
            data-w="-1,0,0.88,1"
            width={1000}
            height={852}
            role="img"
            aria-label="Arun walks to his desk and sits down"
          />

          <img
            className="st-act st-a-tired"
            data-pre=""
            data-act=""
            data-fx="tired"
            data-w="1,1.12,1.98,2.1"
            src="/story/arun-tired.webp"
            alt="Arun tired at his laptop"
          />
          <img
            className="st-act st-a-conf"
            data-pre=""
            data-act=""
            data-fx="conf"
            data-w="2.1,2.22,4.08,4.2"
            src="/story/arun-confused.webp"
            alt="Arun shrugging, confused"
          />
          <img
            className="st-act st-a-teach"
            data-pre=""
            data-act=""
            data-fx="teach"
            data-w="4.2,4.32,7.58,7.7"
            src="/story/teacher-wave.webp"
            alt="The AI teacher waving hello"
          />
          <img
            className="st-act st-a-focus"
            data-pre=""
            data-act=""
            data-fx="focus"
            data-w="10.85,10.97,14.18,14.3"
            src="/story/arun-focus.webp"
            alt="Arun learning on his laptop"
          />
          <div
            className="st-cel"
            data-act=""
            data-fx="cel"
            data-w="20.3,20.42,23.6,24.6"
          >
            <img
              data-pre=""
              src="/story/arun-celebrate.webp"
              alt="Arun celebrating with a working agent"
            />
            <div className="st-scr" aria-hidden="true">
              <span className="st-fade" data-w="20.8,20.92,23.6,24.6">
                $ python agent.py
              </span>
              <b className="st-fade" data-w="21.1,21.22,23.6,24.6">
                ✓ agent is running
              </b>
            </div>
          </div>

          {/* 01 — The decision */}
          <div className="st-it st-c0" data-ix="" data-w="-1,0,0.88,1">
            <span className="st-eb">01 — The decision</span>
            <h1>
              <span className="st-l">
                <span>Build with AI.</span>
              </span>
              <span className="st-l">
                <span className="st-grad">Evolve with it.</span>
              </span>
            </h1>
            <p>
              Arun has tried to learn AI before. This time he wants to build
              something real, with a teacher beside him.
            </p>
            <div className="st-acts">
              <a className="st-btn" href="#start" onClick={goTo("start")}>
                Start free trial
              </a>
            </div>
          </div>

          {/* 02 — The pile */}
          <div className="st-it st-top" data-ix="" data-w="1,1.12,1.98,2.1">
            <span className="st-eb">02 — The pile</span>
            <h2 className="st-sm">
              <span className="st-l">
                <span>Two courses bought.</span>
              </span>
              <span className="st-l">
                <span className="st-grad">Almost none finished.</span>
              </span>
            </h2>
            <p>
              Hours of video. Notes he never opened again. Each course left him
              stuck near the start.
            </p>
            <div className="st-stat">
              <b>~4%</b>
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
          </div>

          {/* 03 — Why he stopped */}
          <div className="st-it" data-w="2.1,2.22,2.63,2.75">
            <span className="st-eb">03 — Why he stopped · 1 of 4</span>
            <h2>
              <span className="st-l">
                <span>Books fit no one.</span>
              </span>
            </h2>
            <p>
              Same examples, same pace, same level for every reader. Fast moving
              AI topics are out of date by the time the book is printed.
            </p>
          </div>
          <div className="st-it" data-w="2.75,2.87,3.18,3.3">
            <span className="st-eb">03 — Why he stopped · 2 of 4</span>
            <h2>
              <span className="st-l">
                <span>Videos are easy to forget.</span>
              </span>
            </h2>
            <p>
              You copy along, it works, and you feel clever. Then you try alone
              and nothing sticks. That is tutorial hell.
            </p>
          </div>
          <div className="st-it" data-w="3.3,3.42,3.73,3.85">
            <span className="st-eb">03 — Why he stopped · 3 of 4</span>
            <h2>
              <span className="st-l">
                <span>Nobody to ask.</span>
              </span>
            </h2>
            <p>
              A forum answer takes a day, if it comes. One confusing step and
              many learners simply stop.
            </p>
          </div>
          <div className="st-it" data-w="3.85,3.97,4.08,4.2">
            <span className="st-eb">03 — Why he stopped · 4 of 4</span>
            <h2>
              <span className="st-l">
                <span>Notes, not something built.</span>
              </span>
            </h2>
            <p>
              A certificate does not run. Most courses end with a toy example
              that has nothing to do with your own goals.
            </p>
          </div>

          {/* 04 — The teacher arrives */}
          <div className="st-it st-top" data-w="4.2,4.32,6.68,6.8">
            <span className="st-eb">04 — The teacher arrives</span>
            <h2 className="st-sm">
              <span className="st-l">
                <span>Learn by building,</span>
              </span>
              <span className="st-l">
                <span className="st-grad">with a teacher.</span>
              </span>
            </h2>
          </div>
          <figure
            className="st-tr"
            aria-label="Example of a first message to your AI teacher"
          >
            <p className="st-ln" data-w="4.5,4.62,6.68,6.8">
              <span className="st-wt">You</span>
              <span>“Start my course.”</span>
            </p>
            <p className="st-ln st-teacher" data-w="4.9,5.02,6.68,6.8">
              <span className="st-wt">Teacher</span>
              <span>What agent do you want to build?</span>
            </p>
            <p className="st-ln" data-w="5.3,5.42,6.68,6.8">
              <span className="st-wt">You</span>
              <span>“A research agent that reads papers.”</span>
            </p>
          </figure>
          <div className="st-stat st-bl" data-ix="" data-w="5.7,5.82,6.68,6.8">
            <b>2σ</b>
            <span>
              better results for students taught one to one than in a class
              (Bloom, 1984,{" "}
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

          {/* 05 — Choose a path: the real, published courses */}
          <div className="st-it st-top" data-ix="" data-w="6.8,6.92,7.58,7.7">
            <span className="st-eb">05 — Choose a path</span>
            <h2>
              <span className="st-l">
                <span>Pick your path.</span>
              </span>
              <span className="st-l">
                <span className="st-grad">Start today.</span>
              </span>
            </h2>
            <p>Lessons 1 and 2 of every course are free.</p>
            {/* The cards sit right under the words, so there is never a gap between them, at any screen size. */}
            <div className="st-cds" data-n={shown.length || undefined}>
              {shown.map((c) => (
                <a
                  key={c.id}
                  className="st-cc"
                  href={`/courses/${c.id}`}
                  aria-label={`${c.title}, ${price(c)}, lessons 1 and 2 free`}
                >
                  <CourseThumb courseId={c.id} title={c.title} />
                  <div>
                    {c.title} <b>{price(c)}</b>
                  </div>
                </a>
              ))}
              {courses && courses.length === 0 && !error && (
                <p className="st-note">New courses are coming soon.</p>
              )}
              {error && (
                <p className="st-note" role="alert">
                  {error}
                </p>
              )}
            </div>
          </div>

          {/* 06 — The road keeps moving: Arun walks past the eras of AI */}
          <div className="st-it st-top" data-w="7.7,7.82,10.73,10.85">
            <span className="st-eb">06 — The road keeps moving</span>
            <h2 className="st-sm">
              <span className="st-l">
                <span>AI moves fast.</span>
              </span>
              <span className="st-l">
                <span className="st-grad">So do these courses.</span>
              </span>
            </h2>
          </div>
          <div
            className="st-world"
            data-w="7.7,7.82,10.73,10.85"
            aria-hidden="true"
          >
            {CLOUDS.map(([p, left, top, width, height]) => (
              <i
                key={left}
                className="st-cl"
                data-st="cloud"
                data-p={p}
                style={{ left, top, width, height }}
              />
            ))}
            <div className="st-gl" data-st="ground" />
            {ERAS.map((era, i) => (
              <div
                key={era.name}
                className={`st-sg${era.next ? " st-nx" : ""}`}
                data-st="sign"
                data-x={SIGN_X[i]}
              >
                <div className="st-pole" />
                <div className="st-card">
                  {era.name}
                  <small>{era.text}</small>
                </div>
              </div>
            ))}
          </div>
          <canvas
            className="st-walkc st-fade"
            data-st="walk"
            data-w="7.7,7.82,10.73,10.85"
            width={316}
            height={560}
            role="img"
            aria-label="Arun walking"
          />
          {/* the road's signposts are decoration for the eye; screen readers get the same list here */}
          <ol className="sr-only" aria-label="Stages AI has moved through">
            {ERAS.map((era) => (
              <li key={era.name}>
                {era.name}: {era.text}
              </li>
            ))}
          </ol>

          {/* 07 — Three taps */}
          <div className="st-it" data-w="10.85,10.97,11.33,11.45">
            <span className="st-eb">07 — Three taps · 1</span>
            <h2>
              <span className="st-l">
                <span>Enroll.</span>
              </span>
            </h2>
            <p>Create an account and enroll in the courses you want.</p>
          </div>
          <div className="st-it" data-w="11.45,11.57,11.98,12.1">
            <span className="st-eb">07 — Three taps · 2</span>
            <h2>
              <span className="st-l">
                <span>Connect.</span>
              </span>
            </h2>
            <p>
              Add your course address to Claude or another AI app that supports
              MCP, sign in once, and click Allow. No keys to copy.
            </p>
          </div>
          <div className="st-it" data-w="12.1,12.22,12.68,12.8">
            <span className="st-eb">07 — Three taps · 3</span>
            <h2>
              <span className="st-l">
                <span>Learn.</span>
              </span>
            </h2>
            <p>
              Say “Start my course.” Your AI teacher asks what agent you want to
              build, then builds it with you, lesson by lesson. You build it
              together.
            </p>
          </div>
          <ol className="st-stp">
            <li data-w="10.85,10.97,12.68,12.8">
              <strong>Enroll</strong>
              <span>Create an account and enroll in the courses you want.</span>
            </li>
            <li data-w="11.45,11.57,12.68,12.8">
              <strong>Connect</strong>
              <span>
                Add your course address, sign in once, and click Allow. No keys
                to copy.
              </span>
            </li>
            <li data-w="12.1,12.22,12.68,12.8">
              <strong>Learn</strong>
              <span>
                Say “Start my course.” Your AI teacher builds it with you,
                lesson by lesson.
              </span>
            </li>
          </ol>

          {/* 08 — Thirty days later */}
          <div className="st-it" data-w="12.8,12.92,14.18,14.3">
            <span className="st-eb">08 — Thirty days later</span>
            <h2 className="st-sm">
              <span className="st-l">
                <span>One small step,</span>
              </span>
              <span className="st-l">
                <span className="st-grad">every single day.</span>
              </span>
            </h2>
            <p>Lesson by lesson, a working agent takes shape.</p>
          </div>

          {/* 13 — Your turn: the real Google sign-in. It is the last scene in time but sits before 09–12 in the page, as in the demo. */}
          <div className="st-it" data-ix="" data-w="20.3,20.42,23.6,24.6">
            <span className="st-eb">13 — Your turn</span>
            <h2>
              <span className="st-l">
                <span>Arun built it.</span>
              </span>
              <span className="st-l">
                <span className="st-grad">Your turn.</span>
              </span>
            </h2>
            <p>
              A free account. Updates are included. Your first lesson takes
              about ten minutes.
            </p>
            <div className="st-su">
              <AuthForm inline />
            </div>
          </div>

          {/* 09 — What you get */}
          <div className="st-it st-top st-hp" data-w="14.3,14.42,15.88,16">
            <span className="st-eb">09 — What you get</span>
            <h2 className="st-sm">
              <span className="st-l">
                <span>A personal AI teacher</span>
              </span>
              <span className="st-l">
                <span className="st-grad">and a project that is yours.</span>
              </span>
            </h2>
            <p>
              You do not follow someone else’s script. You tell the teacher what
              you want to build, and every lesson adds one real piece of it.
            </p>
          </div>
          <div className="st-pan st-g6">
            {FEATURES.map((f, i) => (
              <div
                className="st-gc"
                key={f.title}
                data-w={win(i === 0 ? 14.3 : 14.5 + i * 0.1, 15.88, 16)}
              >
                <b>{f.title}</b>
                <span>{f.text}</span>
              </div>
            ))}
          </div>

          {/* 10 — Compare */}
          <div className="st-it st-top" data-w="16,16.12,17.33,17.45">
            <span className="st-eb">10 — Compare</span>
            <h2 className="st-sm">
              <span className="st-l">
                <span>Books and videos,</span>
              </span>
              <span className="st-l">
                <span className="st-grad">or a teacher that is yours.</span>
              </span>
            </h2>
          </div>
          <div className="st-pan">
            <div className="st-gc st-rw st-hd" data-w="16,16.12,17.33,17.45">
              <span />
              <span>Books and videos</span>
              <span className="st-u">Course of AI</span>
            </div>
            {COMPARE.map(([what, old, ours], i) => (
              <div
                className="st-gc st-rw"
                key={what}
                data-w={win(i === 0 ? 16 : 16.2 + i * 0.1, 17.33, 17.45)}
              >
                <span className="st-k">{what}</span>
                <span className="st-o">{old}</span>
                <span className="st-u">{ours}</span>
              </div>
            ))}
          </div>

          {/* 11 — Is this for you? */}
          <div className="st-it st-top" data-w="17.45,17.57,18.78,18.9">
            <span className="st-eb">11 — Is this for you?</span>
            <h2 className="st-sm">
              <span className="st-l">
                <span>Is this</span>
              </span>
              <span className="st-l">
                <span className="st-grad">for you?</span>
              </span>
            </h2>
          </div>
          <div className="st-pan">
            {(
              [
                ["A good fit if", GOOD_FIT, 17.45, true],
                ["Not ideal if", NOT_IDEAL, 17.7, false],
                ["You will need", YOU_NEED, 17.8, false],
              ] as [string, string[], number, boolean][]
            ).map(([title, list, at, good]) => (
              <div
                className={`st-gc${good ? " st-good" : ""}`}
                key={title}
                data-w={win(at, 18.78, 18.9)}
              >
                <b>{title}</b>
                <ul>
                  {list.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* 12 — Questions */}
          <div className="st-it st-top" data-w="18.9,19.02,20.18,20.3">
            <span className="st-eb">12 — Questions</span>
            <h2 className="st-sm">
              <span className="st-l">
                <span>Frequently asked</span>
              </span>
              <span className="st-l">
                <span className="st-grad">questions.</span>
              </span>
            </h2>
          </div>
          <div className="st-pan">
            {FAQ.map(([question, answer], i) => (
              <details
                className="st-gc"
                key={question}
                data-ix=""
                data-w={win(18.9 + [0, 0.25, 0.35][i], 20.18, 20.3)}
              >
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>

          {/* The small tag above the scene and the progress rail */}
          <div className="st-lab" data-st="label">
            <span>Lessons 1 and 2 are free</span>
          </div>
          <div className="st-thr" data-st="rail" aria-hidden="true">
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}
