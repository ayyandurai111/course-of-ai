import { layoutBars, peakOf } from "./chartMath";
import { shortDate } from "./format";

// A small bar chart drawn as inline SVG (no chart library). One bar per day.
// The words around it (title, total, peak, first and last day) are normal HTML so they stay readable on a phone.
const W = 600;
const H = 140;

export default function Chart(props: {
  title: string;
  data: { date: string; count: number }[];
  tone: "pink" | "blue";
}) {
  const { max, total, bars } = layoutBars(props.data, W, H);
  const peak = peakOf(props.data);
  const first = props.data[0]?.date;
  const last = props.data.at(-1)?.date;
  const summary = `${props.title}, last ${props.data.length} days: ${total} in total${
    peak ? `, busiest day ${peak.count} on ${shortDate(peak.date)}` : ""
  }.`;
  return (
    <figure className={`chart ${props.tone}`}>
      <figcaption>
        <strong>{props.title}</strong>
        <span className="muted small">
          {total} in the last {props.data.length} days
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={summary}
      >
        <line x1="0" x2={W} y1={H - 0.5} y2={H - 0.5} className="axis" />
        {bars.map((b) => (
          <rect
            key={b.label}
            x={b.x}
            y={b.y}
            width={b.width}
            height={b.height}
            rx="2"
          >
            <title>{`${shortDate(b.label)}: ${b.value}`}</title>
          </rect>
        ))}
      </svg>
      <div className="chart-axis muted small" aria-hidden="true">
        <span>{shortDate(first)}</span>
        <span>{max > 0 ? `busiest day: ${max}` : "nothing yet"}</span>
        <span>{shortDate(last)}</span>
      </div>
    </figure>
  );
}
