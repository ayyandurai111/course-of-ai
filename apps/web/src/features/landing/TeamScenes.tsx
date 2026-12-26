// Scenes 06 (visual lessons) and 07 (group study). They are driven by their own 0..1 clock, not by data-w:
// see HOLD in storyTimeline.ts and the drawing code in teamScenes.ts.
import { Flag, Mic, MicOff, MonitorUp, PhoneOff, Video } from "lucide-react";
import "./teamScenes.css";

const FRIENDS = ["Priya", "Karthik", "Divya", "Imran"];
// These two are quiet in their clips, so they show as muted.
const MUTED = ["Karthik", "Divya"];

// Mic state in the corner of a video: muted, mic on, or speaking (CSS picks one from the parent's class).
function MicBadge() {
  return (
    <span className="tm-av" aria-hidden="true">
      <MicOff size={13} className="tm-av-off" />
      <Mic size={13} className="tm-av-on" />
      <span className="tm-bars">
        <b />
        <b />
        <b />
      </span>
    </span>
  );
}
// [x, y, label] on a 640 x 250 canvas. A simplified drawing of the first "Agent skills" lesson.
const NODES: [number, number, string][] = [
  [70, 150, "Request"],
  [215, 150, "Agent"],
  [350, 55, "Catalog"],
  [520, 55, "Skill"],
  [420, 200, "Result"],
];
const CONTROLS = [
  ["Mic", Mic],
  ["Camera", Video],
  ["Share", MonitorUp],
  ["Lead", Flag],
  ["Leave", PhoneOff],
] as const;

export default function TeamScenes() {
  return (
    <div className="tm" data-st="team">
      <div className="st-it st-top" data-tm="h1">
        <span className="st-eb">06 — See it, not just read it</span>
        <h2>
          Every lesson,
          <br />
          <span className="st-grad">drawn in motion.</span>
        </h2>
        <p>Watch each idea move step by step, then check yourself.</p>
      </div>
      <div className="st-it st-top" data-tm="h2">
        <span className="st-eb">07 — Better together</span>
        <h2>
          <span data-tm="t-join">
            Arun brings
            <br />
            <span className="st-grad">his team.</span>
          </span>
          <span data-tm="t-lead" hidden>
            One leads.
            <br />
            <span className="st-grad">Everyone follows.</span>
          </span>
        </h2>
        <p>A live video call beside the lesson, for team plans.</p>
      </div>

      <div className="tm-scene" data-tm="scene">
        <svg className="tm-links" data-tm="links" aria-hidden="true">
          {FRIENDS.map((f) => (
            <g key={f}>
              <path />
              <circle r="6" />
            </g>
          ))}
        </svg>
        <figure className="tm-arun" data-tm="arun">
          <video
            src="/story/study/arun.mp4"
            poster="/story/study/arun-poster.webp"
            muted
            loop
            playsInline
            preload="none"
            aria-label="Arun leading his study group in a video call"
          />
          <figcaption>Arun · Leader</figcaption>
          <MicBadge />
        </figure>
        <div className="tm-lesson" data-tm="lesson">
          <svg
            viewBox="0 0 640 250"
            role="img"
            aria-label="Diagram: a request goes to the agent, the catalog, a skill and then the result"
          >
            {NODES.slice(1).map(([x, y], i) => (
              <path
                key={i}
                data-tm="edge"
                d={`M${NODES[i][0]} ${NODES[i][1]}L${x} ${y}`}
                pathLength={1}
              />
            ))}
            {NODES.map(([x, y, label]) => (
              <g key={label} data-tm="node">
                <rect x={x - 58} y={y - 28} width="116" height="56" rx="14" />
                <text x={x} y={y + 5}>
                  {label}
                </text>
              </g>
            ))}
            <circle data-tm="dot" r="10" />
          </svg>
          <div className="tm-cap">
            <span data-tm="cap">A request arrives</span>
            <span className="tm-quiz" data-tm="quiz">
              ✓ Quiz passed
            </span>
          </div>
        </div>
        {FRIENDS.map((name) => (
          <figure
            className={`tm-tile${MUTED.includes(name) ? " tm-muted" : ""}`}
            data-tm="tile"
            key={name}
          >
            <video
              src={`/story/study/${name.toLowerCase()}.mp4`}
              poster={`/story/study/${name.toLowerCase()}.webp`}
              muted
              loop
              playsInline
              preload="none"
              aria-label={`${name} in the video call`}
            />
            <figcaption>{name}</figcaption>
            <MicBadge />
          </figure>
        ))}
        <p className="tm-toast" data-tm="toast" aria-hidden="true" />
        <div className="tm-dock" data-tm="dock" aria-hidden="true">
          {CONTROLS.map(([label, Glyph]) => (
            <span key={label} className={`tm-ctl tm-${label.toLowerCase()}`}>
              <i>
                <Glyph size={19} />
              </i>
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="tm-foot">
        <a className="st-btn" data-tm="cta" href="/pricing">
          See team plans
        </a>
      </div>
    </div>
  );
}
