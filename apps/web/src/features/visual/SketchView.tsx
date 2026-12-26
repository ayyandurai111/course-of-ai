import { useEffect, useRef } from "react";
import { SketchStage } from "./sketch";
import type { Visual } from "./types";

// Professional courses: the sticky-note sketch instead of the 3D diagram. `run` changes on every step or replay.
export default function SketchView({
  L,
  i,
  run,
}: {
  L: Visual;
  i: number;
  run: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<SketchStage | null>(null);

  // Build the sketch once per lesson; redraw the arrows when the box changes size or the handwriting font arrives.
  useEffect(() => {
    const el = host.current;
    if (!el || !L.sk) return;
    const s = new SketchStage(el, L.sk, L.t);
    stage.current = s;
    s.show(0, false);
    const ro = new ResizeObserver(() => s.relayout());
    ro.observe(el);
    void document.fonts?.ready.then(() => s.relayout());
    return () => {
      ro.disconnect();
      s.destroy();
      stage.current = null;
    };
  }, [L]);

  useEffect(() => {
    stage.current?.show(i, true);
  }, [L, i, run]);

  return (
    <div
      ref={host}
      role="img"
      aria-label={`${L.t}: ${L.S[i]?.t ?? ""}. ${L.S[i]?.p ?? ""}`}
    />
  );
}
