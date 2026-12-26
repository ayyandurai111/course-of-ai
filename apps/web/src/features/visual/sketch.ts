// The sticky-note sketch (Professional courses): notes on a grid, moved by arrows, one layout per lesson (staircase,
// conveyor, gate, branches, funnel, loop, checklist, kit, pile-up). Ported from the "19 sticky-note lesson diagrams"
// page. It draws into one element and has no React in it, so the same code runs in the website and in a preview page.
// Only erasable TypeScript, because a node script may import it too.
import type { Sketch, SketchTpl } from "./types";

export const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

type Place = [number, number, number]; // left %, top %, tilt degrees
type Layout = { h: number; w?: number | number[]; p?: Place[] };

// Where the four notes sit (in % of the stage), their width and the stage height (px) for each layout.
const TP: Record<SketchTpl, Layout> = {
  stairs: {
    h: 380,
    w: 30,
    p: [
      [3, 70, -2],
      [25, 52, 2],
      [47, 34, -2],
      [68, 14, 2],
    ],
  },
  belt: {
    h: 380,
    w: 34,
    p: [
      [5, 14, -2],
      [58, 14, 2],
      [58, 58, -2],
      [5, 58, 2],
    ],
  },
  gate: {
    h: 380,
    w: 34,
    p: [
      [5, 14, -2],
      [58, 14, 2],
      [58, 58, -2],
      [5, 58, 2],
    ],
  },
  tree: {
    h: 380,
    w: 34,
    p: [
      [3, 14, -2],
      [33, 40, 2],
      [3, 72, -2],
      [64, 72, 2],
    ],
  },
  funnel: {
    h: 380,
    w: 31,
    p: [
      [3, 14, -2],
      [66, 14, 2],
      [34, 42, -1],
      [34, 74, 2],
    ],
  },
  cycle: {
    h: 400,
    w: 31,
    p: [
      [35, 12, -2],
      [67, 40, 2],
      [35, 72, -2],
      [3, 40, 2],
    ],
  },
  check: {
    h: 380,
    w: 80,
    p: [
      [16, 6, -1],
      [16, 30, 1],
      [16, 54, -1],
      [16, 78, 1],
    ],
  },
  kit: {
    h: 380,
    w: 41,
    p: [
      [6, 22, -2],
      [53, 22, 2],
      [6, 58, 2],
      [53, 58, -2],
    ],
  },
  pile: { h: 410 },
  // a centre note with the others around it; the note with most arrows is the centre (see places())
  hub: {
    h: 400,
    w: 30,
    p: [
      [35, 37, 0],
      [3, 7, -2],
      [66, 7, 2],
      [35, 77, -1],
    ],
  },
  // a winding road with a milestone at each note
  road: {
    h: 400,
    w: 38,
    p: [
      [3, 68, -2],
      [58, 50, 2],
      [3, 28, -2],
      [58, 6, 2],
    ],
  },
  // two sides face each other
  versus: {
    h: 380,
    w: 37,
    p: [
      [3, 10, -2],
      [60, 10, 2],
      [3, 58, 2],
      [60, 58, -2],
    ],
  },
  // layers: the first note is the foundation at the bottom, the last is the top
  pyramid: {
    h: 400,
    w: [62, 50, 40, 30],
    p: [
      [19, 72, -1],
      [25, 51, 1],
      [30, 30, -1],
      [35, 9, 1],
    ],
  },
  // four quadrants
  matrix: {
    h: 380,
    w: 36,
    p: [
      [7, 13, -2],
      [57, 13, 2],
      [7, 61, 2],
      [57, 61, -2],
    ],
  },
  // a bridge: two ends and a span between
  arc: {
    h: 380,
    w: 30,
    p: [
      [2, 62, -2],
      [17, 13, 2],
      [53, 13, -2],
      [68, 62, 2],
    ],
  },
  // a timeline down the middle, notes on alternate sides
  spine: {
    h: 400,
    w: 40,
    p: [
      [4, 5, -2],
      [56, 28, 2],
      [4, 51, -2],
      [56, 74, 2],
    ],
  },
};
export const TPL_NAME: Record<SketchTpl, string> = {
  stairs: "staircase",
  belt: "conveyor",
  gate: "gate",
  tree: "branches",
  funnel: "funnel",
  cycle: "loop",
  check: "checklist",
  kit: "kit",
  pile: "pile-up",
  hub: "hub",
  road: "road",
  versus: "versus",
  pyramid: "pyramid",
  matrix: "matrix",
  arc: "bridge",
  spine: "spine",
};

const CL: Record<string, string> = {
  yel: "#fff0a3",
  blue: "#cfe0ff",
  org: "#ffd9a8",
  pur: "#e3d4ff",
  acc2: "#cdf0c3",
};
const PAL = ["#fff0a3", "#cfe0ff", "#ffcfdc", "#cdf0c3", "#e3d4ff", "#ffd9a8"];

// The pile-up layout (a chat filling up) has its own notes: id, title, small text, colour, left, top, tilt, step they
// arrive at, width, stays in the old window (1) or goes to the fresh chat (0).
const PN: [
  string,
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
][] = [
  ["l1", "Long report", "pages and pages", "#fff0a3", 5, 68, -3, 0, 33, 1],
  ["kd", "Key detail", "buried inside", "#cfe0ff", 30, 60, 4, 0, 23, 1],
  ["l3", "Your files", "pasted in", "#ffcfdc", 6, 50, 2, 1, 31, 1],
  ["l4", "Replies", "every one", "#cdf0c3", 26, 41, -4, 1, 26, 1],
  ["l5", "More replies", "and more", "#e3d4ff", 7, 31, 3, 2, 31, 1],
  ["l6", "Even more", "still going", "#ffd9a8", 25, 21, -5, 2, 26, 1],
  ["r1", "Short summary", "key parts only", "#cdf0c3", 72, 28, -2, 3, 23, 0],
  ["r2", "Only what matters", "nothing extra", "#fff0a3", 72, 58, 2, 3, 23, 0],
];
const PT = ["l1", "win", "win", "r2"]; // which note or window carries the tag at each step

const SOFT = "#5b6486";
const PEN = "#e4572e";

export class SketchStage {
  private el: Record<string, HTMLElement> = {};
  private pos: Record<string, { x: number; y: number }> = {};
  private i = 0;
  private bg!: SVGElement;
  private ink!: SVGElement;
  private win: HTMLElement | null = null;
  private win2: HTMLElement | null = null;
  private T: SketchTpl;
  private P: Layout;
  private pl: Place[] = []; // where each note sits (left %, top %, tilt)
  private ws: number[] = []; // each note's width in %

  constructor(
    private root: HTMLElement,
    private D: Sketch,
    private title: string,
  ) {
    this.T = D.tpl;
    this.P = TP[D.tpl];
    root.className = `sketch sketch-${this.T}`;
    root.style.height = `${this.P.h}px`;
    root.innerHTML =
      '<svg class="bg" aria-hidden="true"></svg><svg class="ink" aria-hidden="true"></svg>';
    this.bg = root.querySelector("svg.bg")!;
    this.ink = root.querySelector("svg.ink")!;
    if (this.T === "pile") {
      root.insertAdjacentHTML(
        "afterbegin",
        '<div class="win" style="left:3%;width:52%"><span class="wl">Context window</span><div class="lim"><em>limit</em></div></div><div class="win hid" style="left:70%;width:27%"><span class="wl">Fresh chat</span></div>',
      );
      const w = root.querySelectorAll<HTMLElement>(".win");
      this.win = w[0] ?? null;
      this.win2 = w[1] ?? null;
      for (const n of PN)
        this.mk(
          n[0],
          n[1],
          n[2],
          n[3],
          n[4],
          n[5],
          n[6],
          n[8],
          "pn" + (n[9] ? " left" : ""),
        );
    } else {
      this.pl = this.places();
      this.ws = D.N.map(
        (_, k) => (Array.isArray(this.P.w) ? this.P.w[k] : this.P.w) ?? 30,
      );
      D.N.forEach((n, k) => {
        const p = this.pl[k] ?? [0, 0, 0];
        this.mk(
          String(k),
          n[0],
          n[2],
          CL[n[1]] ?? PAL[k % 6]!,
          p[0],
          p[1],
          p[2],
          this.ws[k]!,
          this.T === "kit" ? "pn" : "",
        );
      });
    }
  }

  // Where the notes sit. Most layouts are fixed; in the hub the note with most arrows goes in the middle.
  private places(): Place[] {
    const base = this.P.p!;
    if (this.T !== "hub") return base;
    const deg = this.D.N.map(
      (_, k) => this.D.E.filter((e) => e[0] === k || e[1] === k).length,
    );
    const c = deg.indexOf(Math.max(...deg));
    const out: Place[] = [];
    let slot = 1;
    this.D.N.forEach((_, k) => out.push(k === c ? base[0]! : base[slot++]!));
    return out;
  }

  // One sticky note. It can be dragged; the arrows follow it.
  private mk(
    k: string,
    t: string,
    s: string,
    c: string,
    x: number,
    y: number,
    r: number,
    w: number,
    cls: string,
  ) {
    const d = document.createElement("div");
    d.className = "note " + cls;
    d.style.cssText = `background:${c};left:${x}%;top:${y}%;--r:${r}deg;width:${w}%;${cls ? "" : `transform:rotate(${r}deg)`}`;
    d.innerHTML = `<b>${esc(t)}</b>${s ? `<i>${esc(s)}</i>` : ""}`;
    this.root.appendChild(d);
    this.el[k] = d;
    this.pos[k] = { x, y };
    d.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      d.setPointerCapture(e.pointerId);
      d.classList.add("drag");
      const r0 = this.root.getBoundingClientRect();
      const b = d.getBoundingClientRect();
      const ox = e.clientX - b.left;
      const oy = e.clientY - b.top;
      const wp = (b.width / r0.width) * 100;
      const mv = (ev: PointerEvent) => {
        const nx = Math.max(
          0,
          Math.min(100 - wp, ((ev.clientX - r0.left - ox) / r0.width) * 100),
        );
        const ny = Math.max(
          0,
          Math.min(
            100 - (b.height / r0.height) * 100,
            ((ev.clientY - r0.top - oy) / r0.height) * 100,
          ),
        );
        this.pos[k] = { x: nx, y: ny };
        d.style.left = `${nx}%`;
        d.style.top = `${ny}%`;
        this.lines(false);
      };
      const up = () => {
        d.classList.remove("drag");
        d.removeEventListener("pointermove", mv);
        d.removeEventListener("pointerup", up);
        d.removeEventListener("pointercancel", up);
      };
      d.addEventListener("pointermove", mv);
      d.addEventListener("pointerup", up);
      d.addEventListener("pointercancel", up);
    });
  }

  private tagOn(id: string, t: string, kind: string) {
    this.root.querySelectorAll(".tag").forEach((x) => x.remove());
    if (!t) return;
    const h = document.createElement("div");
    h.className = "tag " + (kind || "");
    h.textContent = t;
    const host = this.el[id] ?? (id === "win" ? this.win : null);
    host?.appendChild(h);
    // A long tag must not run off the board: slide it sideways until it fits.
    if (host) {
      const W = this.root.clientWidth;
      const r = this.root.getBoundingClientRect();
      const b = host.getBoundingClientRect();
      if (b.top - r.top - h.offsetHeight - 14 < 2) h.classList.add("below"); // no room above the note
      const half = h.offsetWidth / 2 + 8;
      const cx = b.left - r.left + b.width / 2;
      const shift = Math.max(half + 4 - cx, Math.min(0, W - 4 - half - cx));
      if (shift) h.style.marginLeft = `${Math.round(shift)}px`;
    }
  }

  /** Show step `i`. With `anim`, the new notes wiggle and the arrow draws itself. */
  show(i: number, anim: boolean) {
    this.i = i;
    const { T, D } = this;
    const s = D.S[i];
    if (!s) return;
    if (T === "pile") {
      for (const n of PN) {
        const d = this.el[n[0]]!;
        d.classList.toggle("in", i >= n[7]);
        if (n[0] === "kd") {
          d.classList.toggle("hot", i >= 2);
          d.classList.toggle("slip", i >= 2);
        }
      }
      const lim = this.win?.querySelector<HTMLElement>(".lim");
      if (lim) lim.style.opacity = i >= 1 ? "1" : "0";
      this.win2?.classList.toggle("hid", i < 3);
      this.root.classList.toggle("late", i >= 3);
      this.win?.classList.remove("shk");
      if (i === 2 && anim && this.win) {
        void this.win.offsetWidth;
        this.win.classList.add("shk");
      }
      if (s.tag) this.tagOn(PT[i] ?? "", s.tag[1], s.tag[2]);
    } else {
      const P = this.pl;
      D.N.forEach((_, k) => {
        const d = this.el[String(k)]!;
        const on = s.on.includes(k);
        d.classList.toggle("on", on);
        d.classList.remove("pop");
        if (T === "kit") d.classList.toggle("in", k <= i || on);
        else
          d.style.transform = on
            ? "rotate(0) scale(1.07)"
            : `rotate(${P[k]?.[2] ?? 0}deg)`;
        if (on && anim && T !== "kit") {
          void d.offsetWidth;
          d.classList.add("pop");
        }
      });
      if (s.tag) this.tagOn(String(s.tag[0]), s.tag[1], s.tag[2]);
    }
    this.lines(anim);
  }

  /** Draw the arrows again, for example after the page was resized. */
  relayout() {
    this.lines(false);
  }

  private box(k: string | number) {
    const r = this.el[String(k)]!.getBoundingClientRect();
    const s = this.root.getBoundingClientRect();
    return {
      x: r.left - s.left + r.width / 2,
      y: r.top - s.top + r.height / 2,
      w: r.width,
      h: r.height,
    };
  }
  private edge(c: Box, t: Box, g: number) {
    const dx = t.x - c.x;
    const dy = t.y - c.y;
    const k =
      Math.min(c.w / 2 / Math.abs(dx || 1e-6), c.h / 2 / Math.abs(dy || 1e-6)) *
        1.1 +
      g / Math.hypot(dx, dy);
    return { x: c.x + dx * k, y: c.y + dy * k };
  }
  private head(e: { x: number; y: number }, a: number) {
    const h = (r: number) =>
      `${e.x - 12 * Math.cos(a + r)} ${e.y - 12 * Math.sin(a + r)}`;
    return `M${h(0.5)} L${e.x} ${e.y} L${h(-0.5)}`;
  }
  private arrow(
    a: number,
    b: number,
    st: "cur" | "past" | "fut",
    anim: boolean,
    bend: number,
  ) {
    const A = this.box(a);
    const B = this.box(b);
    const s0 = this.edge(A, B, 2);
    const e0 = this.edge(B, A, 8);
    const dx = e0.x - s0.x;
    const dy = e0.y - s0.y;
    const c = {
      x: (s0.x + e0.x) / 2 - dy * bend,
      y: (s0.y + e0.y) / 2 + dx * bend,
    };
    const d = `M${s0.x} ${s0.y} Q${c.x} ${c.y} ${e0.x} ${e0.y}`;
    const cur = st === "cur";
    const col = cur ? "var(--pen)" : "var(--ink)";
    const dash = cur || st === "past" ? "" : ' stroke-dasharray="6 7"';
    const draw = (delay: string) =>
      cur && anim ? `class="draw" pathLength="1" ${delay}` : "";
    let o = `<g fill="none" stroke="${col}" stroke-width="${cur ? 3 : 2}" stroke-linecap="round" stroke-linejoin="round" opacity="${cur ? 1 : st === "past" ? 0.65 : 0.28}"${dash}><path ${draw("")} d="${d}"/><path ${draw('style="animation-delay:.9s"')} d="${this.head(e0, Math.atan2(e0.y - c.y, e0.x - c.x))}"/></g>`;
    if (cur)
      o += `<circle r="7" fill="var(--pen)" stroke="var(--ink)" stroke-width="2"><animateMotion dur="1.6s" repeatCount="indefinite" path="${d}"/></circle>`;
    return o;
  }

  private lines(anim: boolean) {
    const { root, D, T, i } = this;
    const W = root.clientWidth;
    const H = root.clientHeight;
    const vb = `0 0 ${W} ${H}`;
    this.ink.setAttribute("viewBox", vb);
    this.bg.setAttribute("viewBox", vb);
    let o = "";
    let g = "";
    const s = D.S[i];
    if (!s) return;
    const hand = (size: number, fill: string, anchor = "start") =>
      `style="font:700 ${size}px Caveat,cursive;fill:${fill};text-anchor:${anchor}"`;
    if (T === "pile") {
      if (i >= 3) {
        const d = `M${W * 0.57} ${H * 0.62} Q${W * 0.63} ${H * 0.4} ${W * 0.69} ${H * 0.46}`;
        o += `<g fill="none" stroke="var(--pen)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path ${anim ? 'class="draw" pathLength="1" ' : ""}d="${d}"/><path ${anim ? 'class="draw" pathLength="1" style="animation-delay:.9s" ' : ""}d="${this.head({ x: W * 0.69, y: H * 0.46 }, 0.9)}"/></g><text x="${W * 0.575}" y="${H * 0.33}" ${hand(20, PEN)}>carry a summary</text>`;
      }
      this.ink.innerHTML = o;
      this.bg.innerHTML = "";
      return;
    }
    const C = [0, 1, 2, 3].map((k) => this.box(k));
    const p = this.pl;
    if (T === "stairs")
      for (const q of p)
        g += `<rect x="${(q[0] / 100) * W}" y="${((q[1] + 21) / 100) * H}" width="${((this.ws[0] ?? 30) / 100) * W}" height="${((100 - q[1] - 21) / 100) * H}" fill="var(--grid)" fill-opacity=".5" stroke="var(--ink)" stroke-opacity=".4" stroke-dasharray="5 5"/>`;
    if (T === "belt" || T === "gate") {
      const pts = C.map((c) => `${c.x} ${c.y}`).join(" L");
      g += `<path d="M${pts}" fill="none" stroke="var(--grid)" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path class="belt" d="M${pts}" fill="none" stroke="var(--ink)" stroke-opacity=".4" stroke-width="2"/>`;
      if (T === "gate") {
        const m = { x: (C[1]!.x + C[2]!.x) / 2, y: (C[1]!.y + C[2]!.y) / 2 };
        const open = i === 1 || i === 2;
        const col = open ? "var(--good)" : "var(--bad)";
        g += `<g transform="translate(${m.x} ${m.y})"><rect x="-44" y="-16" width="9" height="32" rx="2" fill="var(--ink)"/><rect x="35" y="-16" width="9" height="32" rx="2" fill="var(--ink)"/><line x1="-35" y1="0" x2="${open ? -35 : 35}" y2="${open ? -34 : 0}" stroke="${col}" stroke-width="7" stroke-linecap="round"/><rect x="-7" y="${open ? 10 : -3}" width="14" height="11" rx="2" fill="${col}"/></g>`;
      }
    }
    if (T === "funnel") {
      const c2 = C[2]!;
      g += `<g stroke="var(--ink)" stroke-opacity=".45" stroke-dasharray="6 6" stroke-width="2"><line x1="${W * 0.16}" y1="${H * 0.28}" x2="${c2.x - c2.w / 2}" y2="${c2.y - c2.h / 2 + 4}"/><line x1="${W * 0.84}" y1="${H * 0.28}" x2="${c2.x + c2.w / 2}" y2="${c2.y - c2.h / 2 + 4}"/></g>`;
    }
    if (T === "cycle")
      g += `<ellipse cx="${W / 2}" cy="${H * 0.5}" rx="${W * 0.34}" ry="${H * 0.32}" fill="none" stroke="var(--ink)" stroke-opacity=".3" stroke-width="2" stroke-dasharray="3 8" stroke-linecap="round"/><text x="${W / 2}" y="${H * 0.5 + 8}" ${hand(26, SOFT, "middle")}>again ↻</text>`;
    if (T === "check") {
      for (let y = 34; y < H; y += 28)
        g += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="var(--grid)" stroke-width="1.5"/>`;
      g += `<line x1="${W * 0.12}" y1="0" x2="${W * 0.12}" y2="${H}" stroke="var(--bad)" stroke-opacity=".5" stroke-width="2"/>`;
      C.forEach((c, k) => {
        const x = W * 0.04;
        const y = c.y - 12;
        o += `<rect x="${x}" y="${y}" width="24" height="24" rx="3" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>`;
        if (i >= k)
          o += `<path ${anim && k === i ? 'class="draw" pathLength="1" ' : ""}d="M${x + 4} ${y + 13} L${x + 10} ${y + 20} L${x + 27} ${y - 6}" fill="none" stroke="var(--good)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
      });
    }
    if (T === "kit")
      g += `<rect x="${W * 0.03}" y="${H * 0.06}" width="${W * 0.94}" height="${H * 0.88}" rx="10" fill="var(--card)" fill-opacity=".5" stroke="var(--ink)" stroke-width="2" stroke-dasharray="8 6"/><text x="${W * 0.06}" y="${H * 0.13}" ${hand(22, SOFT)}>${esc(this.title.replace(/&/g, "and"))}</text>`;
    g += this.scenery(T, C, W, H, hand);
    if (T !== "check") {
      const only = T === "belt" || T === "gate" || T === "road";
      const pk = D.S.map((x) => x.pk?.join());
      const seen = pk.slice(0, i);
      D.E.forEach((e, k) => {
        void k;
        const key = e.join();
        const cur = s.pk?.join() === key;
        const past = seen.includes(key);
        if (only && !cur) return;
        o += this.arrow(
          e[0],
          e[1],
          cur ? "cur" : past ? "past" : "fut",
          anim,
          T === "funnel" || T === "tree" ? 0.12 : 0.16,
        );
      });
      if (T === "cycle")
        o += this.arrow(3, 0, i === D.S.length - 1 ? "cur" : "fut", anim, 0.16);
    }
    this.bg.innerHTML = g;
    this.ink.innerHTML = o;
  }

  // The drawing behind the notes of the newer layouts.
  private scenery(
    T: SketchTpl,
    C: Box[],
    W: number,
    H: number,
    hand: (n: number, f: string, a?: string) => string,
  ) {
    const dash =
      'fill="none" stroke="var(--ink)" stroke-opacity=".32" stroke-width="2" stroke-dasharray="6 7" stroke-linecap="round"';
    if (T === "hub") {
      const deg = this.D.N.map(
        (_, k) => this.D.E.filter((e) => e[0] === k || e[1] === k).length,
      );
      const c = C[deg.indexOf(Math.max(...deg))]!;
      return [0.3, 0.5]
        .map(
          (f) =>
            `<circle cx="${c.x}" cy="${c.y}" r="${Math.min(W, H) * f}" ${dash}/>`,
        )
        .join("");
    }
    if (T === "road") {
      const d = smooth(C);
      return `<path d="${d}" fill="none" stroke="var(--grid)" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path class="belt" d="${d}" fill="none" stroke="var(--ink)" stroke-opacity=".4" stroke-width="2"/>`;
    }
    if (T === "versus")
      return `<rect x="${W * 0.02}" y="${H * 0.04}" width="${W * 0.46}" height="${H * 0.92}" rx="10" fill="var(--grid)" fill-opacity=".3" ${dash}/><rect x="${W * 0.52}" y="${H * 0.04}" width="${W * 0.46}" height="${H * 0.92}" rx="10" fill="var(--grid)" fill-opacity=".3" ${dash}/><g transform="translate(${W / 2} ${H / 2})"><circle r="23" fill="var(--card)" stroke="var(--ink)" stroke-width="2.5"/><text y="9" ${hand(28, PEN, "middle")}>vs</text></g>`;
    if (T === "pyramid")
      return `<path d="M${W * 0.5} ${H * 0.03} L${W * 0.97} ${H * 0.96} L${W * 0.03} ${H * 0.96} Z" fill="var(--grid)" fill-opacity=".35" ${dash}/>`;
    if (T === "matrix")
      return `<rect x="${W * 0.03}" y="${H * 0.05}" width="${W * 0.47}" height="${H * 0.45}" fill="var(--grid)" fill-opacity=".45"/><rect x="${W * 0.5}" y="${H * 0.5}" width="${W * 0.47}" height="${H * 0.45}" fill="var(--grid)" fill-opacity=".45"/><path d="M${W * 0.5} ${H * 0.04} V${H * 0.96} M${W * 0.03} ${H * 0.5} H${W * 0.97}" ${dash}/>`;
    if (T === "arc") {
      const d = `M${W * 0.1} ${H * 0.9} Q${W * 0.5} ${-H * 0.28} ${W * 0.9} ${H * 0.9}`;
      return `<path d="${d}" fill="none" stroke="var(--grid)" stroke-width="30" stroke-linecap="round"/><path class="belt" d="${d}" fill="none" stroke="var(--ink)" stroke-opacity=".4" stroke-width="2"/><rect x="${W * 0.06}" y="${H * 0.88}" width="${W * 0.08}" height="${H * 0.1}" rx="3" fill="var(--ink)" fill-opacity=".55"/><rect x="${W * 0.86}" y="${H * 0.88}" width="${W * 0.08}" height="${H * 0.1}" rx="3" fill="var(--ink)" fill-opacity=".55"/>`;
    }
    if (T === "spine") {
      let o = `<path d="M${W / 2} ${H * 0.02} V${H * 0.98}" fill="none" stroke="var(--ink)" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>`;
      C.forEach((c, k) => {
        const left = c.x < W / 2;
        o += `<path d="M${W / 2} ${c.y} H${left ? c.x + c.w / 2 : c.x - c.w / 2}" stroke="var(--ink)" stroke-opacity=".4" stroke-width="2" stroke-dasharray="4 5"/><circle cx="${W / 2}" cy="${c.y}" r="9" fill="var(--card)" stroke="var(--ink)" stroke-width="2.5"/><text x="${W / 2}" y="${c.y + 5}" ${hand(15, SOFT, "middle")}>${k + 1}</text>`;
      });
      return o;
    }
    return "";
  }

  destroy() {
    this.root.innerHTML = "";
    this.el = {};
  }
}

type Box = { x: number; y: number; w: number; h: number };

// A smooth curve through the middle of each note (Catmull-Rom turned into Bezier pieces).
function smooth(pts: Box[]) {
  let d = `M${pts[0]!.x} ${pts[0]!.y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(i - 1, 0)]!;
    const b = pts[i]!;
    const c = pts[i + 1]!;
    const e = pts[Math.min(i + 2, pts.length - 1)]!;
    d += ` C${b.x + (c.x - a.x) / 6} ${b.y + (c.y - a.y) / 6} ${c.x - (e.x - b.x) / 6} ${c.y - (e.y - b.y) / 6} ${c.x} ${c.y}`;
  }
  return d;
}
