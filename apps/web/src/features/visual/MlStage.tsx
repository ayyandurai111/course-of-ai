import { useId, useState } from "react";
import type { MlColour, Viz } from "./types";

// The picture of one step in a machine-learning lesson. It draws what the step's `viz` data says: points and curves,
// bars, tables of a worked calculation, cards, the formula, and the symbols. `run` changes on every step and every
// replay, so the animations start again.
const W = 640;
const COL: Record<MlColour, string> = {
  good: "var(--ml-good)",
  bad: "var(--ml-bad)",
  pred: "var(--ml-pred)",
  act: "var(--ml-act)",
};
const delay = (s: number) => ({ animationDelay: `${s}s` });

function Scatter({ v }: { v: Extract<Viz, { k: "scatter" }> }) {
  const id = useId();
  const [x0, x1] = v.x;
  const [y0, y1] = v.y;
  const sx = (x: number) => 55 + ((x - x0) / (x1 - x0)) * 565;
  const sy = (y: number) => 300 - ((y - y0) / (y1 - y0)) * 280;
  const d = (p: [number, number][]) =>
    p
      .map(
        ([a, b], j) =>
          `${j ? "L" : "M"}${sx(a).toFixed(1)} ${sy(b).toFixed(1)}`,
      )
      .join(" ");
  return (
    <svg viewBox={`0 0 ${W} 345`} role="img" aria-label={v.note ?? "Chart"}>
      <defs>
        <clipPath id={id}>
          <rect x="55" y="20" width="565" height="280" />
        </clipPath>
      </defs>
      <path d="M55 300H620M55 20V300" className="ml-axis" />
      <text x="620" y="330" className="ml-small ml-end">
        {v.xl} →
      </text>
      <text x="8" y="14" className="ml-small ml-start">
        {v.yl}
      </text>
      {v.bars?.p.map(([x, a, b], j) => (
        <line
          key={`b${j}`}
          className="ml-grow"
          style={delay(0.3 + j * 0.1)}
          x1={sx(x)}
          x2={sx(x)}
          y1={sy(Math.min(Math.max(a, y0), y1))}
          y2={sy(Math.min(Math.max(b, y0), y1))}
          stroke={COL[v.bars!.c]}
          strokeWidth="3"
        />
      ))}
      {v.lines?.map((l, j) => (
        <path
          key={`l${j}`}
          className={l.dash ? undefined : "ml-draw"}
          d={d(l.p)}
          fill="none"
          stroke={COL[l.c]}
          strokeWidth={l.dash ? 3 : 4}
          strokeDasharray={l.dash ? "6 5" : undefined}
          clipPath={`url(#${id})`}
        >
          {l.from && (
            <animate
              attributeName="d"
              values={`${d(l.from)};${d(l.p)}`}
              dur="2.4s"
              fill="freeze"
            />
          )}
        </path>
      ))}
      {v.pts.map(([x, y], j) => (
        <circle
          key={`p${j}`}
          className="ml-pop"
          style={delay(j * 0.08)}
          cx={sx(x)}
          cy={sy(y)}
          r="7"
          fill="var(--ml-act)"
        />
      ))}
      {v.test?.map(([x, y], j) => (
        <circle
          key={`t${j}`}
          className="ml-pop"
          style={delay(0.2 + j * 0.15)}
          cx={sx(x)}
          cy={sy(y)}
          r="8"
          fill="var(--surface, #fff)"
          stroke="var(--ml-act)"
          strokeWidth="3"
          strokeDasharray="3 2"
        />
      ))}
      <g className="ml-small ml-start">
        <circle cx="70" cy="40" r="6" fill="var(--ml-act)" />
        <text x="82" y="44">
          Training data
        </text>
        {v.test && (
          <>
            <circle
              cx="230"
              cy="40"
              r="6"
              fill="none"
              stroke="var(--ml-act)"
              strokeWidth="2.5"
            />
            <text x="242" y="44">
              Test data
            </text>
          </>
        )}
      </g>
      {v.note && (
        <text x="330" y="70" className="ml-note">
          {v.note}
        </text>
      )}
    </svg>
  );
}

// Flow and bars are HTML, not SVG: long words wrap inside their box and nothing is cut off on a phone.
function Flow({ items }: { items: string[] }) {
  return (
    <ol className="ml-flow">
      {items.map((t, j) => (
        <li key={t} className="ml-pop" style={delay(j * 0.4)}>
          <div className={["ml-yel", "ml-blue", "ml-org"][j % 3]}>{t}</div>
        </li>
      ))}
    </ol>
  );
}

function Bars({ rows }: { rows: Extract<Viz, { k: "bars" }>["rows"] }) {
  const max = Math.max(...rows.flatMap((r) => r.v.map((x) => x.v)), 1);
  return (
    <div className="ml-bars">
      {rows.map((r) => (
        <div key={r.l}>
          <b>{r.l}</b>
          {r.v.map((x, k) => (
            <div className="ml-bar" key={x.n}>
              <span>
                <i
                  className="ml-grow"
                  style={{
                    ...delay(k * 0.35),
                    width: `${Math.max((x.v / max) * 100, 1)}%`,
                    background: COL[x.c],
                  }}
                />
              </span>
              <small>
                {x.n} {x.v}
              </small>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Symbols({
  items,
}: {
  items: Extract<Viz, { k: "symbols" }>["items"];
}) {
  const [on, setOn] = useState(0);
  const x = items[on]!;
  return (
    <div className="ml-pad">
      <div className="ml-chips">
        {items.map((it, j) => (
          <button
            key={it.s}
            type="button"
            className={j === on ? "ml-chip on" : "ml-chip"}
            aria-pressed={j === on}
            onClick={() => setOn(j)}
          >
            {it.s}
          </button>
        ))}
      </div>
      <div className="ml-card" aria-live="polite">
        <b>{x.s}</b> = {x.n}
        {x.r && <small>{x.r}</small>}
        <p>{x.d}</p>
      </div>
    </div>
  );
}

export default function MlStage({
  viz,
  title,
  run,
}: {
  viz: Viz;
  title: string;
  run: string;
}) {
  return (
    <div className="ml-body" key={run} aria-label={title}>
      {viz.k === "scatter" && <Scatter v={viz} />}
      {viz.k === "flow" && <Flow items={viz.items} />}
      {viz.k === "bars" && <Bars rows={viz.rows} />}
      {viz.k === "symbols" && <Symbols items={viz.items} />}
      {viz.k === "table" && (
        <div className="ml-two">
          {viz.tables.map((t, a) => (
            <div className="ml-tbw ml-pop" style={delay(a * 0.5)} key={t.title}>
              <b>{t.title}</b>
              <table className="ml-tb">
                <thead>
                  <tr>
                    {t.cols.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {t.rows.map((r, j) => (
                    <tr
                      key={j}
                      className="ml-pop"
                      style={delay(0.15 + j * 0.12)}
                    >
                      {r.map((c, k) => (
                        <td key={k}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {t.foot && <p>{t.foot}</p>}
            </div>
          ))}
        </div>
      )}
      {viz.k === "cards" && (
        <div className="ml-cards">
          {viz.items.map((c, j) => (
            <div
              key={c.h}
              className={`ml-pop ml-${c.c}`}
              style={delay(j * 0.3)}
            >
              <h4>{c.h}</h4>
              {c.l.map((x) => (
                <p key={x}>{x}</p>
              ))}
              <strong>→ {c.a}</strong>
            </div>
          ))}
        </div>
      )}
      {viz.k === "formula" && (
        <div className="ml-pad">
          {viz.rows.map((r, j) => (
            <div key={r.lhs} className="ml-frow ml-pop" style={delay(j * 0.4)}>
              <span className="ml-chip">{r.lhs}</span> ={" "}
              <span className="ml-chip">{r.rhs}</span>
              {r.note && <small>{r.note}</small>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
