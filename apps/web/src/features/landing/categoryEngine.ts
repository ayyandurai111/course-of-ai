import { createCategoryBackground } from "./categoryBackground";
// Draws the course categories for a clock p that runs 0..1 (see PICK in storyTimeline.ts).
const CATEGORIES = [
  {
    dir: "ai",
    name: "AI Engineer",
    frames: 20,
    learn: [
      "build agents with tools and MCP",
      "answer questions from your documents with RAG",
      "give agents context, memory and skills",
      "test agents and keep them safe",
    ],
  },
  {
    dir: "founder",
    name: "Office Work",
    frames: 21,
    learn: [
      "hand work to AI agents safely",
      "ask AI clearly and check what it gives back",
      "run a marketing campaign from research to results",
      "check finance numbers and support HR work",
    ],
  },
  {
    dir: "ml",
    name: "ML & DL Engineer",
    frames: 17,
    learn: [
      "understand models, loss and gradient descent",
      "prepare data and choose the right algorithm",
      "build neural networks from zero",
      "understand Transformers and LLMs",
    ],
  },
];

/** Walk cycles for each category of scroll. */
const CYCLES = 4;

const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function createCategoryScene(root: HTMLElement, still: () => boolean) {
  const title = root.querySelector("h2")!;
  const line = root.querySelector("p")!;
  const canvas = root.querySelector("canvas")!;
  const bg = root.querySelector<HTMLElement>(".st-cat-bg")!;
  const ctx = canvas.getContext("2d");
  const images: HTMLImageElement[][] = [];
  let last = 0;
  const background = createCategoryBackground(bg);

  // Frames are downloaded only when the reader gets near.
  function load() {
    if (images.length) return;
    for (const c of CATEGORIES)
      images.push(
        Array.from({ length: c.frames }, (_, i) => {
          const im = new Image();
          im.onload = () => render(last);
          im.src = `/story/courses/${c.dir}/${String(i + 1).padStart(3, "0")}.webp`;
          return im;
        }),
      );
  }

  function paint(im: HTMLImageElement, alpha: number) {
    if (!ctx || !im.complete || !im.naturalWidth) return;
    const k = Math.min(
      canvas.width / im.naturalWidth,
      canvas.height / im.naturalHeight,
    );
    const w = im.naturalWidth * k;
    const h = im.naturalHeight * k;
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, (canvas.width - w) / 2, canvas.height - h, w, h);
  }

  function render(p: number) {
    last = p;
    if (!images.length) return;
    const at = p * CATEGORIES.length;
    const i = Math.min(CATEGORIES.length - 1, Math.floor(at));
    const q = at - i;
    const mix = i < CATEGORIES.length - 1 ? clamp((q - 0.9) / 0.1) : 0;
    const j = mix > 0.5 ? i + 1 : i;
    const step = Math.max(0, Math.min(3, Math.floor((at - j - 0.12) / 0.19)));
    background.render(
      j,
      // Only the first category builds up; the next ones carry straight on.
      still() || j > 0 ? 1 : clamp((at + 0.3) / 0.9),
      still() ? 0 : performance.now() / 1000,
    );
    title.textContent = `${CATEGORIES[j].name}.`;
    line.textContent = `You will learn to ${CATEGORIES[j].learn[step]}.`;

    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx?.clearRect(0, 0, width, height);
    // One continuous walk across all categories: the step carries on while the clothes change.
    const phase = still() ? 0 : (at * CYCLES) % 1;
    const frame = (c: number) =>
      images[c][Math.round(phase * images[c].length) % images[c].length];
    if (ctx && mix) ctx.globalCompositeOperation = "lighter";
    paint(frame(i), 1 - mix);
    if (mix) paint(frame(i + 1), mix);
    if (ctx) ctx.globalCompositeOperation = "source-over";
  }

  return { load, render };
}
