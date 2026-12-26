// The scroll engine of the landing story. Ported from the demo (Course_of_AI_Arun_story_fixed.html), same maths.
//
// How it works: the page holds one tall "track" with a sticky, screen-sized "stage" inside. Scrolling does not
// move the stage; it moves a clock. Every element with data-w="a,b,c,d" fades in between a and b (story time),
// stays until c, and fades out by d. Arun himself is a canvas that plays a pre-rendered frame sequence.
// The engine writes straight to the DOM (no React state) so scrolling never causes a React render.
import {
  BACKGROUND,
  DARK_FROM,
  GLOW,
  LABELS,
  UN,
  anchorProgress,
  blend,
  holdAt,
  smooth,
  storyTimeAt,
  walkEase,
  windowAt,
} from "./storyTimeline";
import type { AnchorName, HoldAnchorName } from "./storyTimeline";
import { createTeamScenes } from "./teamSceneEngine";

export const HERO_FRAMES = 94; // /story/hero/00.webp .. 93.webp : Arun walks to his desk and sits down
export const WALK_FRAMES = 41; // /story/walk/00.webp .. 40.webp : one walking cycle, looped
export const PILE_FRAMES = 97; // /story/pile/00.webp .. 96.webp : the books stack up around him
const PILE_FROM = 1;
const PILE_TO = 4.05;
const HERO_END = 0.85; // the hero sequence is spread over story time 0 .. HERO_END
// Measured from the sprite: one 41-frame cycle moves the planted foot ~0.44 x figure height (feet never skate).
const STRIDE = 0.44;
const SMOOTH = 10; // how quickly the picture catches up with the scroll position (higher = snappier)
const GIVE_UP_MS = 8000; // never keep the loading skeleton longer than this

const frameUrl = (kind: "hero" | "walk" | "pile", i: number) =>
  `/story/${kind}/${String(i).padStart(2, "0")}.webp`;

type Item = {
  el: HTMLElement;
  w: number[];
  o: number;
  ix: boolean;
  act: boolean;
  fx: string;
};

// Per-picture motion on top of the fade. t = story time, o = current opacity.
const FX: Record<string, (t: number, o: number) => string> = {
  hv: (t) => `scale(${1 + 0.03 * t})`,
  teach: (t) => {
    const s = smooth((t - 6.8) / 0.5);
    const i = 1 - smooth((t - 4.1) / 0.6);
    return `translateX(${i * 42 + s * 6}vw) scale(${1 - 0.2 * s})`;
  },
  focus: (t, o) =>
    `translateY(${(1 - o) * 40}px) scale(${1 + Math.min(0.05, 0.012 * (t - 10.7))})`,
  cel: (_t, o) => `translateY(${(1 - o) * 70}px)`,
};

export type StoryEngine = {
  /** Re-read the [data-w] elements. Call after React adds or removes some (the course cards). */
  collect(): void;
  /** Smooth-scroll to a scene. */
  goTo(name: AnchorName | HoldAnchorName): void;
  destroy(): void;
};

export function createStoryEngine(
  root: HTMLElement,
  opts: { beforeFirstFrame?: () => void } = {},
): StoryEngine {
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s);
  const track = q("[data-st=track]")!;
  const stage = q("[data-st=stage]")!;
  const rail = q<HTMLElement>("[data-st=rail] i")!;
  const orb = q("[data-st=orb]")!;
  const walkCanvas = q<HTMLCanvasElement>("[data-st=walk]")!;
  const heroCanvas = q<HTMLCanvasElement>("[data-st=hero]")!;
  const ground = q("[data-st=ground]")!;
  const label = q("[data-st=label]")!;
  const loader = q("[data-st=loader]");
  const clouds = Array.from(
    root.querySelectorAll<HTMLElement>("[data-st=cloud]"),
  );
  const signs = Array.from(
    root.querySelectorAll<HTMLElement>("[data-st=sign]"),
  );
  const wx = walkCanvas.getContext("2d");
  const hx = heroCanvas.getContext("2d");
  const html = document.documentElement;

  // The stage and track are sized in svh (CSS), which never changes on a phone. window.innerHeight DOES change
  // whenever the browser's address bar slides in or out, so using it here made the page "adjust" on the first
  // touch-scroll and pulled the animation out of step. This invisible probe is exactly 100svh tall, so the maths
  // uses the same number as the CSS. (Browsers without svh give 0: fall back to innerHeight.)
  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  root.appendChild(probe);
  const vh = () => probe.offsetHeight || innerHeight;

  // The stage grows to the live visible height (100dvh) so no blank strip shows under it once the address bar
  // hides. The track is made taller by the same (lvh - svh) difference in CSS, so the distance the stage stays
  // pinned, and therefore the timeline length, is unchanged. This probe is the largest viewport (100lvh), a fixed
  // number, so the maths below never moves while the bar slides. (Without lvh support: same as vh().)
  const probeL = document.createElement("div");
  probeL.setAttribute("aria-hidden", "true");
  probeL.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:100lvh;visibility:hidden;pointer-events:none";
  root.appendChild(probeL);
  const maxScroll = () => track.offsetHeight - (probeL.offsetHeight || vh());

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let still = reduced.matches;
  const onMotion = () => {
    still = reduced.matches;
    kick();
  };
  reduced.addEventListener?.("change", onMotion);
  const team = createTeamScenes(q("[data-st=team]")!, () => still);

  // ---- elements that follow the timeline
  let items: Item[] = [];
  function collect() {
    items = Array.from(root.querySelectorAll<HTMLElement>("[data-w]")).map(
      (el) => ({
        el,
        w: (el.dataset.w ?? "").split(",").map(Number),
        o: -1, // forces the first render to write every element
        ix: el.hasAttribute("data-ix"),
        act: el.hasAttribute("data-act"),
        fx: el.dataset.fx ?? "",
      }),
    );
    if (ready) draw();
  }

  // ---- geometry of the road scene
  let signX: number[] = [];
  let anchorX = 0;
  let figH = 1;
  let roadLength = 1;
  function measure() {
    const r = walkCanvas.getBoundingClientRect();
    figH = r.height || 1;
    anchorX = r.left + r.width / 2;
    signX = signs.map(
      (s) => (parseFloat(s.dataset.x ?? "0") / 100) * innerWidth,
    );
    roadLength = (signX[signX.length - 1] ?? 0) - anchorX - innerWidth * 0.22;
  }

  // ---- frames
  const heroImgs: HTMLImageElement[] = [];
  const walkImgs: HTMLImageElement[] = [];
  let lastHero = -1;
  let lastPile = -1;
  const pileCanvas = q<HTMLCanvasElement>("[data-st=pile]")!;
  const px = pileCanvas.getContext("2d");
  const pileImgs: HTMLImageElement[] = [];
  let lastWalk = -1;
  let lastTag = "";
  let lastDark = false;

  const loaded = (im?: HTMLImageElement) =>
    !!im && im.complete && im.naturalWidth > 0;

  function render(t: number) {
    const [br, bg, bb] = blend(BACKGROUND, t);
    stage.style.background = `rgb(${br},${bg},${bb})`;
    // On a phone the screen is taller than the stage (100svh) while the address bar is hidden. Paint the track
    // behind it in the same colour so that strip never shows the plain page colour: no flash, no "adjusting".
    track.style.background = stage.style.background;
    stage.style.setProperty("--hc", blend(GLOW, t).join(","));
    const dark = t > DARK_FROM;
    if (dark !== lastDark) {
      lastDark = dark;
      root.classList.toggle("st-dk", dark);
      html.classList.toggle("story-dark", dark);
    }

    for (const it of items) {
      const o = windowAt(t, it.w);
      if (Math.abs(o - it.o) > 0.0008) {
        it.o = o;
        it.el.style.setProperty("--o", String(o));
        if (it.act) it.el.style.opacity = String(o);
        // Nothing that is invisible may be clicked or tabbed to. Plain text stays in the page for readers
        // and search engines; only things you can press (links, buttons, the sign-in) are switched off.
        if (it.ix) {
          it.el.inert = o < 0.05;
          it.el.style.pointerEvents = o > 0.5 ? "auto" : "none";
        } else {
          it.el.style.pointerEvents = o > 0.02 ? "" : "none";
        }
      }
      if (it.act && it.o > 0 && FX[it.fx])
        it.el.style.transform = FX[it.fx](t, it.o);
    }

    const orbOpacity = Math.max(
      windowAt(t, [-1, 0, 7.58, 7.7]),
      windowAt(t, [10.85, 10.97, 14.18, 14.3]),
      windowAt(t, [20.3, 20.42, 23.6, 24.6]),
    );
    orb.style.opacity = String(orbOpacity);
    orb.style.transform = `rotate(${t * 16}deg)`;

    // Arun walks to his desk: show the single nearest frame. Blending two neighbouring frames showed a
    // ghosted double image (head, hands) whenever the reader was between two frames.
    const hp = Math.max(0, Math.min(1, t / HERO_END)) * (HERO_FRAMES - 1);
    const hn = Math.min(HERO_FRAMES - 1, Math.round(hp));
    if (hx && hn !== lastHero && loaded(heroImgs[hn])) {
      lastHero = hn;
      hx.clearRect(0, 0, hx.canvas.width, hx.canvas.height);
      hx.drawImage(heroImgs[hn], 0, 0);
    }

    // The books. The canvas starts exactly over the hero picture, then glides to the middle of the screen.
    if (px && t > 0.9 && t < 4.2) {
      const pp = Math.max(
        0,
        Math.min(1, (t - PILE_FROM) / (PILE_TO - PILE_FROM)),
      );
      let pn = Math.round(pp * (PILE_FRAMES - 1));
      while (pn > 0 && !loaded(pileImgs[pn])) pn--; // still downloading: hold the latest one we have
      if (pn !== lastPile && loaded(pileImgs[pn])) {
        lastPile = pn;
        px.drawImage(pileImgs[pn], 0, 0);
      }
      const e = smooth((t - PILE_FROM) / 0.22);
      // the hero's scale() grows from its own transform-origin, which getBoundingClientRect includes
      const from = heroCanvas.getBoundingClientRect();
      pileCanvas.style.transform = "none";
      const to = pileCanvas.getBoundingClientRect();
      // one hero pixel is 0.84 pile pixels, and the hero starts 180 pile pixels in (measured from the clip)
      const hs = from.height / 852 / 0.84;
      const k = hs / (to.width / 1200);
      const dx = from.left - 180 * hs - to.left;
      const dy = from.top - to.top;
      pileCanvas.style.transform = `translate(${dx * (1 - e)}px, ${dy * (1 - e)}px) scale(${k + (1 - k) * e})`;
    }

    // Side-scroller: Arun walks in place, the world moves, feet never slide.
    const dist = walkEase((t - 7.9) / 2.75) * roadLength;
    const fi =
      ((Math.round((dist / (STRIDE * figH)) * WALK_FRAMES) % WALK_FRAMES) +
        WALK_FRAMES) %
      WALK_FRAMES;
    if (wx && fi !== lastWalk && loaded(walkImgs[fi])) {
      lastWalk = fi;
      wx.clearRect(0, 0, walkCanvas.width, walkCanvas.height);
      wx.drawImage(walkImgs[fi], 0, 0);
    }
    ground.style.backgroundPositionX = `${Math.round(-dist)}px`;
    signs.forEach((s, i) => {
      const x = signX[i] - dist;
      s.style.transform = `translate3d(${Math.round(x)}px,0,0)`;
      s.classList.toggle("st-on", x < anchorX + innerWidth * 0.26);
    });
    for (const c of clouds)
      c.style.transform = `translate3d(${Math.round(-dist * parseFloat(c.dataset.p ?? "0"))}px,0,0)`;

    // The small tag above the scene. A fresh node restarts its pop-in animation.
    let j = 0;
    LABELS.forEach((l, i) => {
      if (t >= l[0] - 0.05) j = i;
    });
    // Scenes 06 and 07 play while story time waits, so they name their own tag.
    const p = holdAt(cur);
    const [, text, teal] =
      p > 0 && p < 1
        ? p < 0.43
          ? [0, "Visual lessons", 0]
          : [0, "Group study", 1]
        : LABELS[j];
    if (text !== lastTag) {
      lastTag = String(text);
      const old = label.firstElementChild as HTMLElement;
      const fresh = old.cloneNode(false) as HTMLElement;
      fresh.textContent = lastTag;
      label.classList.toggle("st-t", teal === 1);
      label.replaceChild(fresh, old);
    }

    label.classList.toggle("st-hide", t > 0.95 && t < 4.2);

    rail.style.transform = `scaleY(${Math.min(1, cur / UN)})`;
  }

  // Both clocks at once: the story, and the scenes that play while the story waits (HOLD).
  function draw() {
    render(storyTimeAt(cur));
    const p = holdAt(cur);
    team.render(p);
  }

  // ---- scroll -> clock, with a little inertia
  let cur = 0; // smoothed scroll time
  let raf = 0;
  let lastFrame = 0;
  let ready = false;
  function target() {
    const max = maxScroll();
    const y = -track.getBoundingClientRect().top;
    return Math.max(0, Math.min(1, y / Math.max(1, max))) * UN;
  }
  function loop(now: number) {
    const dt = lastFrame
      ? Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000))
      : 1 / 60;
    lastFrame = now;
    const tgt = target();
    const d = tgt - cur;
    cur =
      still || Math.abs(d) < 0.0003
        ? tgt
        : cur + d * (1 - Math.exp(-dt * SMOOTH));
    if (ready) draw();
    if (Math.abs(tgt - cur) > 0.0003) raf = requestAnimationFrame(loop);
    else {
      raf = 0;
      lastFrame = 0;
    }
  }
  function kick() {
    if (!raf) raf = requestAnimationFrame(loop);
  }
  const onResize = () => {
    measure();
    kick();
  };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", onResize);

  // ---- smooth jump to a scene (the "Start free" buttons)
  let jump = 0;
  function scrollToY(y: number) {
    cancelAnimationFrame(jump);
    if (still) {
      scrollTo(0, y);
      return;
    }
    const y0 = scrollY;
    const dy = y - y0;
    const dur = Math.min(3600, Math.max(1200, (Math.abs(dy) / vh()) * 170));
    const t0 = performance.now();
    const step = (n: number) => {
      const k = Math.min(1, (n - t0) / dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      scrollTo(0, y0 + dy * e);
      if (k < 1) jump = requestAnimationFrame(step);
    };
    jump = requestAnimationFrame(step);
  }
  const stopJump = () => cancelAnimationFrame(jump);
  const stopEvents = ["wheel", "touchstart", "keydown"] as const;
  for (const ev of stopEvents)
    addEventListener(ev, stopJump, { passive: true });

  function goTo(name: AnchorName | HoldAnchorName) {
    const max = maxScroll();
    const top = track.getBoundingClientRect().top + scrollY;
    scrollToY(top + anchorProgress(name) * max);
  }

  // ---- preload everything, then start. Never get stuck: errors count as loaded, and there is a time limit.
  let destroyed = false;
  const statics = Array.from(
    root.querySelectorAll<HTMLImageElement>("img[data-pre]"),
  );
  const total = statics.length + HERO_FRAMES + WALK_FRAMES;
  let done = 0;
  let started = false;
  function start() {
    if (started || destroyed) return;
    started = true;
    clearTimeout(giveUp);
    const first = walkImgs[0];
    if (loaded(first)) {
      walkCanvas.width = first.naturalWidth;
      walkCanvas.height = first.naturalHeight;
    }
    const firstHero = heroImgs[0];
    if (loaded(firstHero)) {
      heroCanvas.width = firstHero.naturalWidth;
      heroCanvas.height = firstHero.naturalHeight;
    }
    // fetched after the first paint, so the page does not wait for them
    for (let i = 0; i < PILE_FRAMES; i++) {
      const im = new Image();
      im.onload = () => {
        lastPile = -1;
        kick();
      };
      im.src = frameUrl("pile", i);
      pileImgs[i] = im;
    }
    measure();
    opts.beforeFirstFrame?.(); // a deep link (/#how) scrolls here, before the first frame, so there is no fast-forward
    cur = target();
    ready = true;
    collect();
    draw();
    if (loader) {
      loader.style.opacity = "0";
      setTimeout(() => {
        if (!destroyed) loader.style.display = "none";
      }, 400);
    }
    kick();
  }
  const giveUp = setTimeout(start, GIVE_UP_MS);
  function step() {
    done++;
    if (done >= total) start();
  }
  if (loader) {
    loader.style.display = "";
    loader.style.opacity = "";
  }
  const settle = (im: HTMLImageElement) =>
    (im.decode ? im.decode() : Promise.resolve()).then(step, step);
  for (const im of statics) settle(im);
  for (let i = 0; i < HERO_FRAMES; i++) {
    const im = new Image();
    im.src = frameUrl("hero", i);
    heroImgs[i] = im;
    settle(im);
  }
  for (let i = 0; i < WALK_FRAMES; i++) {
    const im = new Image();
    im.src = frameUrl("walk", i);
    walkImgs[i] = im;
    settle(im);
  }
  collect();

  return {
    collect,
    goTo,
    destroy() {
      destroyed = true;
      team.destroy();
      clearTimeout(giveUp);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(jump);
      probe.remove();
      removeEventListener("scroll", kick);
      removeEventListener("resize", onResize);
      for (const ev of stopEvents) removeEventListener(ev, stopJump);
      reduced.removeEventListener?.("change", onMotion);
      html.classList.remove("story-dark");
      root.classList.remove("st-dk");
    },
  };
}
