// Draws scenes 06 and 07 for a clock p that runs 0..1 (see HOLD in storyTimeline.ts). Like storyEngine.ts it
// writes straight to the DOM, so scrolling never causes a React render.
//   0.02-0.30  the lesson diagram draws itself      0.38-0.50  it shrinks and Arun arrives under it
//   0.52-0.70  four friends join                    0.68-0.75  the call controls rise
//   0.76-0.94  Arun leads, everyone follows         0.93       "See team plans"
import { smooth } from "./storyTimeline";

const STEPS = [
  "A request arrives",
  "The agent sees a short list",
  "A match: load the skill",
  "It follows your steps",
];
const POINTS = [
  [70, 150],
  [215, 150],
  [350, 55],
  [520, 55],
  [420, 200],
];
// The order the friends join in (index into the tiles).
const JOIN_ORDER = [1, 0, 2, 3];
const ARUN_RATIO = 520 / 784; // width / height of Arun's card (the video is cropped to fill it)

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const seg = (p: number, a: number, b: number) => smooth((p - a) / (b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createTeamScenes(root: HTMLElement, still: () => boolean) {
  const one = <T extends Element = HTMLElement>(n: string) =>
    root.querySelector(`[data-tm="${n}"]`) as unknown as T;
  const all = <T extends Element = HTMLElement>(n: string) =>
    Array.from(root.querySelectorAll(`[data-tm="${n}"]`)) as unknown as T[];
  const [h1, h2, tJoin, tLead] = ["h1", "h2", "t-join", "t-lead"].map((n) =>
    one(n),
  );
  const scene = one("scene");
  const lesson = one("lesson");
  const arun = one("arun");
  const links = Array.from(one<SVGSVGElement>("links").querySelectorAll("g"));
  const edges = all<SVGPathElement>("edge");
  const nodes = all<SVGGElement>("node");
  const dot = one<SVGCircleElement>("dot");
  const tiles = all("tile");
  const videos = [arun, ...tiles].map((t) => t.querySelector("video")!);
  const [cap, quiz, toast, dock, cta] = [
    "cap",
    "quiz",
    "toast",
    "dock",
    "cta",
  ].map((n) => one(n));

  const foot = root.querySelector<HTMLElement>(".tm-foot")!;
  // Same rule as story.css uses for phones and upright screens.
  const narrow = window.matchMedia(
    "(max-width: 720px), (orientation: portrait)",
  );
  let last = -1;
  // Who is speaking changes every few seconds: Arun, Priya, Arun, Imran (the clips where they talk).
  const TURNS = [arun, tiles[0], arun, tiles[3]];
  let turn = 0;
  let talking: number | undefined;
  const speak = (who?: HTMLElement) => {
    for (const el of [arun, ...tiles])
      el.classList.toggle("tm-talk", el === who);
  };
  let size = "";

  const show = (el: HTMLElement, o: number) => {
    el.style.opacity = String(o);
    el.style.visibility = o < 0.02 ? "hidden" : "visible";
  };
  const text = (el: HTMLElement, s: string) => {
    if (el.textContent !== s) el.textContent = s;
  };
  const play = (on: boolean) => {
    if (on && !still()) {
      if (talking === undefined) {
        speak(TURNS[turn]);
        talking = window.setInterval(() => {
          turn = (turn + 1) % TURNS.length;
          // someone who has not joined yet cannot speak
          const next = TURNS[turn];
          speak(next.style.visibility === "visible" ? next : arun);
        }, 2600);
      }
    } else {
      window.clearInterval(talking);
      talking = undefined;
      speak();
    }
    for (const v of videos) {
      if (on && !still()) {
        if (v.paused) v.play().catch(() => undefined); // the poster stays if the browser says no
      } else if (!v.paused) v.pause();
    }
  };

  function render(p: number) {
    const on = p > 0 && p < 1;
    const now = `${root.clientWidth}x${root.clientHeight}`;
    if (p === last && now === size) return;
    last = p;
    size = now;
    // A slower fade on the way out, so the road scene feels like the next page of one story.
    const out = seg(p, 0.97, 1);
    show(root, on ? seg(p, 0, 0.04) * (1 - out) : 0);
    root.inert = !on;
    play(on && p > 0.5);
    if (!on) return;

    // The words sit where every scene puts them; the picture and the button take the room that is left.
    const stacked = narrow.matches;
    const below = Math.max(
      h1.offsetTop + h1.offsetHeight,
      h2.offsetTop + h2.offsetHeight,
    );
    scene.style.top = stacked ? `${below + 10}px` : "";
    foot.style.top = stacked ? "" : `${below + 24}px`;

    const W = scene.clientWidth;
    const H = scene.clientHeight;
    const small = W < 620;

    // 1. the lesson draws itself
    const d = seg(p, 0.02, 0.3) * 4;
    const k = Math.min(3, Math.floor(d));
    nodes.forEach((n, i) => {
      n.style.opacity = String(i ? mix(0.18, 1, clamp(d - i + 1.3)) : 1);
      n.classList.toggle("tm-on", i === Math.round(d));
    });
    edges.forEach((e, i) => {
      e.style.strokeDashoffset = String(1 - clamp(d - i));
    });
    dot.setAttribute("cx", String(mix(POINTS[k][0], POINTS[k + 1][0], d - k)));
    dot.setAttribute(
      "cy",
      String(mix(POINTS[k][1], POINTS[k + 1][1], d - k) - 28),
    );
    show(quiz, seg(p, 0.31, 0.35));

    // 2. the lesson shrinks and waits above Arun
    const m = seg(p, 0.38, 0.5);
    const lw = lesson.offsetWidth;
    const lh = lesson.offsetHeight || 1;
    const ah = H * 0.84;
    const aw = Math.min(ah * ARUN_RATIO, W * (small ? 0.54 : 0.6));
    const arunH = aw / ARUN_RATIO;
    const aTop = H - arunH;
    const s0 = Math.min(1, (H - 10) / lh);
    const s1 = Math.max(
      0.16,
      Math.min(0.4, (aTop - 8) / lh, (H * 0.2) / lh),
    );
    lesson.style.left = `${(W - lw) / 2}px`;
    lesson.style.top = `${mix((H - lh * s0) / 2, 0, m)}px`;
    lesson.style.transform = `scale(${mix(s0, s1, m)})`;
    const lead = seg(p, 0.76, 0.94);
    const step = Math.min(3, Math.floor(lead * 3.99));
    text(cap, STEPS[lead > 0 ? step : Math.min(3, Math.round(d))]);
    show(h1, 1 - seg(p, 0.37, 0.43));
    show(h2, seg(p, 0.43, 0.49));
    tJoin.hidden = lead > 0;
    tLead.hidden = lead === 0;
    const a = seg(p, 0.4, 0.52);
    arun.style.width = `${aw}px`;
    arun.style.left = `${(W - aw) / 2}px`;
    arun.style.top = `${aTop + (1 - a) * 90}px`;
    show(arun, a);

    // 3. four friends join: two on each side of his card
    const gap = small ? 6 : 12;
    const tw = Math.min(170, (W - aw) / 2 - gap, ((arunH - 90) / 2) * 0.75);
    const th = (tw * 4) / 3;
    const top = aTop + Math.max(0, (arunH - 80 - 2 * th - gap) / 2);
    const left = (W - aw) / 2 - gap - tw;
    const right = (W + aw) / 2 + gap;
    const pos = [
      [left, top],
      [left, top + th + gap],
      [right, top],
      [right, top + th + gap],
    ];
    let joined = 0;
    let newest = 0;
    tiles.forEach((el, n) => {
      const at = 0.52 + JOIN_ORDER.indexOf(n) * 0.045;
      const j = seg(p, at, at + 0.06);
      const dir = n < 2 ? -1 : 1;
      if (j > 0.5) {
        joined++;
        if (JOIN_ORDER.indexOf(n) >= JOIN_ORDER.indexOf(newest) || joined === 1)
          newest = n;
      }
      el.style.width = `${tw}px`;
      el.style.height = `${th}px`;
      el.style.left = `${pos[n][0] + dir * (1 - j) * W * 0.4}px`;
      el.style.top = `${pos[n][1] + (1 - j) * 60}px`;
      el.style.transform = `rotate(${dir * (1 - j) * 14}deg)`;
      show(el, j);

      // the leader's place travels from the lesson to every screen
      const [path, ball] = links[n].children;
      links[n].style.display = lead > 0 ? "" : "none";
      if (lead > 0) {
        const x = pos[n][0] + tw / 2;
        const y = pos[n][1];
        const sx = W / 2 + (dir * lw * s1) / 2;
        const sy = (lh * s1) / 2;
        const cx = (sx + x) / 2;
        const cy = Math.min(sy, y) - 24;
        const t = (lead * 3) % 1;
        const u = 1 - t;
        path.setAttribute("d", `M${sx} ${sy} Q ${cx} ${cy} ${x} ${y}`);
        ball.setAttribute(
          "cx",
          String(u * u * sx + 2 * u * t * cx + t * t * x),
        );
        ball.setAttribute(
          "cy",
          String(u * u * sy + 2 * u * t * cy + t * t * y),
        );
      }
    });
    const names = ["Priya", "Karthik", "Divya", "Imran"];
    text(
      toast,
      lead > 0
        ? `Step ${step + 1} · everyone moved together`
        : `${names[newest]} joined · ${joined + 1} in the room`,
    );
    show(toast, seg(p, 0.55, 0.58) * (1 - seg(p, 0.94, 0.96)));
    const dk = seg(p, 0.68, 0.75);
    dock.style.transform = `translate(-50%, ${(1 - dk) * 90}px)`;
    show(dock, dk);
    dock.classList.toggle("tm-leading", lead > 0);
    show(cta, seg(p, 0.82, 0.86));
  }

  return {
    render,
    destroy() {
      play(false);
    },
  };
}
