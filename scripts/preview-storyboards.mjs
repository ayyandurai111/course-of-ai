// Writes one HTML page with the storyboards of some lessons, drawn by the same code as the website (no build needed).
//   node scripts/preview-storyboards.mjs [out.html] [course/lesson-folder ...]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import {
  panelArt,
  roughFrame,
  TILTS,
} from "../apps/web/src/features/visual/storyboardArt.ts";

const [out = "storyboard-preview.html", ...which] = process.argv.slice(2);
const css = readFileSync("apps/web/src/features/visual/visual.css", "utf8");
const sb = css.slice(css.indexOf("/* ---------- storyboard"));
const font =
  "node_modules/@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2";
const face = existsSync(font)
  ? `@font-face{font-family:"Patrick Hand";src:url("file://${process.cwd()}/${font}") format("woff2")}`
  : "";

const lessons = which.length
  ? which
  : [
      "ai-agents-automation-for-office-work/lesson-14-agent-watching-email-and-calendar",
    ];
const body = lessons
  .map((id) => {
    const v = JSON.parse(readFileSync(`courses/${id}/visual.json`, "utf8"));
    const panels = v.S.map((s, i) => {
      const t = TILTS[i % 4];
      return `<div class="sb" style="min-width:0"><div class="sb-panel" style="--r:${t.r};animation:none"><span class="sb-num">${i + 1}</span><div class="sb-frame" style="--t:${t.t}">${roughFrame(`${id}-${i}`)}<svg class="sb-art" viewBox="0 0 280 200">${panelArt(s.sb, i, id)}</svg></div><div class="sb-cap" style="--c:var(--${s.sb.c});--cr:${t.cr}">${s.sb.cap}</div></div></div>`;
    }).join("");
    return `<h2>${v.t}</h2><div class="grid sb-stage">${panels}</div>`;
  })
  .join("");

writeFileSync(
  out,
  `<!doctype html><meta charset="utf-8"><style>${face}
:root{--ink:#1a1b2e;--muted:#5b6078;--line:#e3e6f2;--accent:#0b9479;--err:#b42318}
body{margin:0;font:15px system-ui;background:#f5f6fc;color:#1a1b2e;padding:18px}
.visual{--blue:#dbe5fb;--org:#fbd9c4;--pur:#e6e1fa;--yel:#fff1b8;--acc2:#dcf5ee;max-width:1240px;margin:auto}
h2{margin:22px 0 10px}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:30px 34px}
${sb}</style><div class="visual">${body}</div>`,
);
console.log("wrote", out);
