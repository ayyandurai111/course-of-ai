// The background behind Arun: two cards and four icons that stay in place,
// while their contents and colour change with the category.
import { ICONS } from "./categoryIcons";

const COLORS = ["#0b9479", "#e8773a", "#7c4dbe"];
const TITLES = [
  ["Agent run", "Workflow"],
  ["Revenue", "Campaigns"],
  ["Model fit", "Training loss"],
];
// Positions as fractions of the screen: cards, then icons above and below them.
const WIDE = {
  cards: [0.22, 0.78],
  icons: [
    [0.22, 0.41],
    [0.22, 0.89],
    [0.78, 0.41],
    [0.78, 0.89],
  ],
};
const NARROW = {
  cards: [0.18, 0.82],
  icons: [
    [0.16, 0.45],
    [0.16, 0.86],
    [0.84, 0.45],
    [0.84, 0.86],
  ],
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function createCategoryBackground(layer: HTMLElement) {
  const canvas = document.createElement("canvas");
  const icons = document.createElement("div");
  layer.append(canvas, icons);
  const g = canvas.getContext("2d");
  let shown = -1;

  function line(points: number[][]) {
    if (!g) return;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
  function dot(x: number, y: number, r: number) {
    if (!g) return;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  /** What is inside one card, built up as k goes from 0 to 1. */
  function chart(
    cat: number,
    side: number,
    k: number,
    t: number,
    X: number,
    Y: number,
    w: number,
    h: number,
    small: boolean,
  ) {
    if (!g) return;
    const color = COLORS[cat];
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 2;
    const curve = (f: (u: number) => number) => {
      const points: number[][] = [];
      for (let a = 0; a <= Math.max(1, Math.round(40 * k)); a++)
        points.push([X + (a / 40) * w, Y + f(a / 40) * h]);
      line(points);
      const [x, y] = points[points.length - 1];
      dot(x, y, 3.5);
    };
    const grid = () => {
      g.strokeStyle = "#1a1b2e14";
      g.lineWidth = 1;
      for (let a = 0; a < 4; a++)
        line([
          [X, Y + (a * h) / 3],
          [X + w, Y + (a * h) / 3],
        ]);
      g.strokeStyle = color;
      g.lineWidth = 2;
    };

    if (cat === 0 && side === 0) {
      // a checklist that ticks itself
      [0.85, 0.6, 0.75, 0.5].forEach((length, a) => {
        const y = Y + (h * (a + 0.5)) / 4;
        const done = k * 5 > a + 1;
        g.fillStyle = done ? color : "#1a1b2e14";
        dot(X + 5, y, 5);
        if (done) {
          g.strokeStyle = "#fff";
          g.lineWidth = 1.5;
          line([
            [X + 2.5, y],
            [X + 4.5, y + 2],
            [X + 8, y - 2],
          ]);
        }
        g.fillStyle = "#1a1b2e18";
        g.fillRect(X + 18, y - 3, (w - 18) * length, 6);
      });
    } else if (cat === 0) {
      // an agent workflow
      const nodes = [
        [0.5, 0.08],
        [0.15, 0.5],
        [0.5, 0.5],
        [0.85, 0.5],
        [0.5, 0.92],
      ].map(([u, v]) => [X + u * w, Y + v * h]);
      [
        [0, 1],
        [0, 2],
        [0, 3],
        [1, 4],
        [2, 4],
        [3, 4],
      ].forEach(([a, b], n) => {
        g.strokeStyle = "#1a1b2e22";
        g.lineWidth = 1;
        line([nodes[a], nodes[b]]);
        if (k * 6 <= n) return;
        const f = (t * 0.45 + n * 0.17) % 1;
        dot(
          nodes[a][0] + (nodes[b][0] - nodes[a][0]) * f,
          nodes[a][1] + (nodes[b][1] - nodes[a][1]) * f,
          2.5,
        );
      });
      nodes.forEach(([x, y]) => dot(x, y, small ? 4 : 7));
    } else if (cat === 1 && side === 0) {
      grid();
      curve((u) => 0.92 - 0.8 * u * u - 0.06 * Math.sin(u * 14));
    } else if (cat === 1) {
      [0.3, 0.45, 0.4, 0.62, 0.75, 0.95].forEach((v, a) => {
        const height = h * v * clamp(k * 7 - a);
        g.globalAlpha = a === 5 ? 1 : 0.28;
        g.fillRect(X + (a * w) / 6 + 2, Y + h - height, w / 6 - 5, height);
      });
      g.globalAlpha = 1;
    } else if (side === 0) {
      grid();
      g.globalAlpha = 0.45;
      for (let a = 0; a < 16; a++) {
        const u = a / 15;
        dot(
          X + u * w,
          Y + h * (0.85 - 0.7 * u + 0.09 * Math.sin(a * 7)),
          small ? 2 : 3,
        );
      }
      g.globalAlpha = 1;
      line([
        [X, Y + h * (0.45 + 0.4 * k)],
        [X + w, Y + h * (0.55 - 0.4 * k)],
      ]);
    } else {
      grid();
      curve((u) => 0.92 - 0.86 * Math.exp(-4.5 * u));
    }
  }

  function render(cat: number, k: number, t: number) {
    const W = layer.clientWidth;
    const H = layer.clientHeight;
    if (!W || !H) return;
    const small = W < 600;
    const layout = small ? NARROW : WIDE;

    if (cat !== shown) {
      shown = cat;
      icons.style.color = COLORS[cat];
      icons.innerHTML = ICONS[cat]
        .map(
          (i) =>
            `<figure><span>${i.svg}</span><figcaption>${i.label}</figcaption></figure>`,
        )
        .join("");
    }
    Array.from(icons.children as HTMLCollectionOf<HTMLElement>).forEach(
      (el, n) => {
        el.style.left = `${layout.icons[n][0] * 100}%`;
        el.style.top = `${layout.icons[n][1] * H - 30}px`;
        el.classList.toggle("on", k > n * 0.08);
      },
    );

    const ratio = window.devicePixelRatio || 1;
    if (
      canvas.width !== Math.round(W * ratio) ||
      canvas.height !== Math.round(H * ratio)
    ) {
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
    }
    if (!g) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineCap = g.lineJoin = "round";

    // dotted links from each card to its icons
    g.strokeStyle = COLORS[cat];
    g.lineWidth = 1;
    g.setLineDash([3, 6]);
    g.lineDashOffset = -t * 18;
    g.globalAlpha = 0.4 * k;
    layout.icons.forEach(([x, y], n) =>
      line([
        [x * W, y * H],
        [layout.cards[n >> 1] * W, 0.67 * H],
      ]),
    );
    g.setLineDash([]);
    g.globalAlpha = 1;

    layout.cards.forEach((center, side) => {
      const width = small ? Math.min(W * 0.3, 130) : Math.min(W * 0.22, 300);
      const height = width * (small ? 1.1 : 0.72);
      const pad = width * 0.1;
      g.save();
      g.translate(center * W - width / 2, 0.67 * H - height / 2);
      g.shadowColor = "#1a1b2e1f";
      g.shadowBlur = 36;
      g.shadowOffsetY = 14;
      g.fillStyle = "#fff";
      g.beginPath();
      g.roundRect(0, 0, width, height, small ? 10 : 16);
      g.fill();
      g.shadowColor = "transparent";
      g.fillStyle = "#1a1b2e";
      g.textAlign = "left";
      g.font = `700 ${small ? 11 : 14}px "Plus Jakarta Sans Variable", system-ui`;
      g.fillText(TITLES[cat][side], pad, pad + (small ? 9 : 12));
      const top = pad + (small ? 22 : 34);
      chart(
        cat,
        side,
        k,
        t,
        pad,
        top,
        width - pad * 2,
        height - top - pad,
        small,
      );
      g.restore();
    });
  }

  return { render };
}
