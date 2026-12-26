import { useMemo } from "react";
import { TILTS, panelArt, roughFrame } from "./storyboardArt";
import type { Visual } from "./types";

// Professional courses: a hand-drawn comic panel instead of the 3D diagram. One panel per step; the panel changes
// when the step changes and draws itself. Everything in it comes from the step's "Go deeper" text (step.sb).
// `run` changes on every step or replay, which restarts the drawing.
export default function Storyboard({
  L,
  i,
  run,
  seed,
}: {
  L: Visual;
  i: number;
  run: string;
  seed: string;
}) {
  const s = L.S[i]!;
  const p = s.sb;
  const art = useMemo(() => (p ? panelArt(p, i, seed) : ""), [p, i, seed]);
  const frame = useMemo(() => roughFrame(`${seed}-${i}`), [seed, i]);
  if (!p) return null;
  const tilt = TILTS[i % TILTS.length]!;
  return (
    <div className="sb" role="group" aria-label="Storyboard">
      <div className="sb-panel" key={run} style={{ ["--r" as string]: tilt.r }}>
        <span className="sb-num" aria-hidden>
          {i + 1}
        </span>
        <div className="sb-frame" style={{ ["--t" as string]: tilt.t }}>
          <span dangerouslySetInnerHTML={{ __html: frame }} />
          {/* The drawing is built from our own lesson file, and every piece of text in it is escaped. */}
          <svg
            className="sb-art"
            viewBox="0 0 280 200"
            role="img"
            aria-label={p.cap}
            dangerouslySetInnerHTML={{ __html: art }}
          />
        </div>
        <div
          className="sb-cap"
          style={{
            ["--c" as string]: `var(--${p.c})`,
            ["--cr" as string]: tilt.cr,
          }}
        >
          {p.cap}
        </div>
      </div>
    </div>
  );
}
