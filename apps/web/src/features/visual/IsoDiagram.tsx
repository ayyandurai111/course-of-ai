import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  Archive,
  Bomb,
  Brain,
  CircleCheck,
  ClipboardList,
  Flame,
  Gamepad2,
  Heart,
  HelpCircle,
  Library,
  Lock,
  Plug,
  Search,
  Star,
  Timer,
  Trophy,
  Unlink,
  X,
  type LucideIcon,
} from "lucide-react";
import { bubbleSpot } from "./layout";
import type { Visual } from "./types";

type Pt = [number, number];
// Lucide icon for each icon key used in visual.json.
const ICONS: Record<string, LucideIcon> = {
  a: CircleCheck,
  boom: Bomb,
  broken: Unlink,
  cross: X,
  d: Library,
  fire: Flame,
  g: Archive,
  game: Gamepad2,
  heart: Heart,
  lock: Lock,
  m: Brain,
  o: Plug,
  p: ClipboardList,
  q: HelpCircle,
  r: Search,
  star: Star,
  timer: Timer,
  trophy: Trophy,
};
const CX = 300;
const CY = 170;
const A0 = Math.PI / 4;
const K0 = 0.58;
const R = 36; // half size of a block
const HOME = { a: A0, k: K0, z: 1, px: 0, py: 0 };

const travel = (a: Pt, b: Pt) =>
  ({
    "--a": `${a[0]}px,${a[1]}px`,
    "--b": `${b[0]}px,${b[1]}px`,
  }) as CSSProperties;

// A point on the lesson's flat layout becomes a point on the 3D floor, so the first view matches visual.json.
const toFloor = (x: number, y: number): Pt => {
  const dx = x - CX;
  const dy = (y - CY) / K0;
  return [
    dx * Math.cos(A0) + dy * Math.sin(A0),
    -dx * Math.sin(A0) + dy * Math.cos(A0),
  ];
};

/** `run` changes on every step or replay, which restarts the moving dot without resetting the view. */
export default function IsoDiagram({
  L,
  i,
  run,
}: {
  L: Visual;
  i: number;
  run: string;
}) {
  const [view, setView] = useState(HOME);
  const [moved, setMoved] = useState<Record<string, Pt>>({});
  const drag = useRef<{
    id?: string;
    pan: boolean;
    x: number;
    y: number;
  } | null>(null);
  const reset = () => {
    setView(HOME);
    setMoved({});
  };
  useEffect(reset, [L]);

  const svg = useRef<SVGSVGElement>(null);

  const { a, k, z, px, py } = view;
  const sin = Math.sin(a);
  const cos = Math.cos(a);
  const P = (x: number, y: number, h = 0): Pt => [
    CX + x * cos - y * sin,
    CY + (x * sin + y * cos) * k - h * 0.85,
  ];
  const pts = (list: [number, number, number][]) =>
    list.map((p) => P(...p).join()).join(" ");
  const floor = Object.fromEntries(
    Object.entries(L.N).map(([id, n]) => [
      id,
      moved[id] ?? toFloor(n[0], n[1]),
    ]),
  );
  const screen = Object.fromEntries(
    Object.entries(floor).map(([id, p]) => [id, P(...p)]),
  );
  const flat = {
    N: Object.fromEntries(
      Object.entries(L.N).map(([id, n]) => [
        id,
        [...screen[id]!, n[2], n[3], n[4]],
      ]),
    ),
  } as unknown as Pick<Visual, "N">;

  const s = L.S[i]!;
  const from = screen[s.pk ? s.pk[0] : s.bub ? s.bub[0] : ""];
  const end = s.pk ? screen[s.pk[1]] : from;
  const spot = bubbleSpot(flat, s);
  const depth = (id: string) => floor[id]![0] * sin + floor[id]![1] * cos;

  const down = (e: PointerEvent<SVGSVGElement>) => {
    // Dragging must never start a text selection or drag the page's words along.
    e.preventDefault();
    window.getSelection()?.removeAllRanges();
    const id =
      (e.target as Element).closest("[data-id]")?.getAttribute("data-id") ??
      undefined;
    // Right button, middle button or Shift moves the whole scene.
    const pan = e.button > 0 || e.shiftKey;
    drag.current = {
      id: pan ? undefined : id,
      pan,
      x: e.clientX,
      y: e.clientY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const f = Math.max(
      600 / e.currentTarget.clientWidth,
      396 / e.currentTarget.clientHeight,
    );
    const dx = (e.clientX - d.x) * f;
    const dy = (e.clientY - d.y) * f;
    d.x = e.clientX;
    d.y = e.clientY;
    if (d.pan) {
      setView((v) => ({ ...v, px: v.px + dx, py: v.py + dy }));
      return;
    }
    if (!d.id) {
      // Empty space: the view stays fixed. No turning, no tilting, no sliding by accident.
      return;
    }
    const X = dx / z;
    const Y = dy / (z * k);
    const [x, y] = floor[d.id]!;
    setMoved((m) => ({
      ...m,
      [d.id!]: [x + X * cos + Y * sin, y - X * sin + Y * cos],
    }));
  };
  const up = () => {
    drag.current = null;
  };
  // A very large floor, so the grid fills the container even when the view is moved.
  const grid = Array.from({ length: 81 }, (_, n) => (n - 40) * 60);

  return (
    <>
      <div className="viewport">
        <svg
          ref={svg}
          onContextMenu={(e) => e.preventDefault()}
          viewBox="0 -24 600 396"
          className={s.on.length ? "lit" : undefined}
          role="img"
          aria-label={`${s.t}. ${s.p}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <g
            transform={`translate(${CX + px} ${CY + py}) scale(${z}) translate(${-CX} ${-CY})`}
          >
            {grid.map((g) => (
              <g className="floor" key={g}>
                <polyline
                  points={pts([
                    [g, -2400, 0],
                    [g, 2400, 0],
                  ])}
                />
                <polyline
                  points={pts([
                    [-2400, g, 0],
                    [2400, g, 0],
                  ])}
                />
              </g>
            ))}
            {Object.entries(L.E).map(([key, [from_, to]]) => (
              <line
                key={key}
                className={s.ed.includes(key) ? "edge on" : "edge"}
                x1={screen[from_]![0]}
                y1={screen[from_]![1]}
                x2={screen[to]![0]}
                y2={screen[to]![1]}
              />
            ))}
            {Object.keys(L.N)
              .sort((m, n) => depth(m) - depth(n))
              .map((id) => {
                const [, , icon, label, colour] = L.N[id]!;
                const [x, y] = floor[id]!;
                const on = s.on.includes(id);
                const Icon = ICONS[icon] ?? HelpCircle;
                const low = on ? -8 : -20;
                const high = low + 38;
                const c: Pt[] = [
                  [x - R, y - R],
                  [x + R, y - R],
                  [x + R, y + R],
                  [x - R, y + R],
                ];
                const [tx, ty] = P(x, y, high);
                const [lx, ly] = P(x, y, low);
                return (
                  <g key={id} data-id={id} className={on ? "nd on" : "nd"}>
                    <polygon
                      className="shadow"
                      points={pts(c.map((p) => [...p, -22]))}
                    />
                    {c.map((p, j) => {
                      const q = c[(j + 1) % 4]!;
                      const face =
                        ((p[0] + q[0]) / 2 - x) * sin +
                        ((p[1] + q[1]) / 2 - y) * cos;
                      if (face <= 0) return null;
                      const side = pts([
                        [...p, high],
                        [...q, high],
                        [...q, low],
                        [...p, low],
                      ]);
                      return (
                        <g key={j}>
                          <polygon
                            className="face"
                            points={side}
                            fill={`var(--${colour})`}
                          />
                          <polygon
                            className="shade"
                            points={side}
                            opacity={0.06 + (0.12 * face) / R}
                          />
                        </g>
                      );
                    })}
                    <polygon
                      className="face"
                      points={pts(c.map((p) => [...p, high]))}
                      fill={`var(--${colour})`}
                    />
                    <Icon
                      pointerEvents="none"
                      x={tx - 17}
                      y={ty - 24}
                      size={34}
                      color="#1a1b2e"
                      strokeWidth={1.75}
                      aria-hidden
                    />
                    <rect
                      className="pill"
                      x={lx - label.length * 4.4 - 9}
                      y={ly + 25}
                      width={label.length * 8.8 + 18}
                      height="21"
                      rx="10.5"
                    />
                    <text x={lx} y={ly + 40}>
                      {label}
                    </text>
                  </g>
                );
              })}
            {s.pk && from && end && (
              <circle
                key={`d${run}`}
                className="move pk"
                r="9"
                style={travel(from, end)}
              />
            )}
            {s.bub && spot && (
              <g
                key={`b${run}`}
                className={`move bub ${s.bub[2] ?? ""}`}
                style={travel(spot.from, spot.to)}
              >
                <rect
                  x={-spot.width / 2}
                  y="-18"
                  width={spot.width}
                  height="36"
                  rx="9"
                />
                <text y="6">{s.bub[1]}</text>
              </g>
            )}
          </g>
        </svg>
        <p className="hint">Drag a block to move it.</p>
      </div>
    </>
  );
}
