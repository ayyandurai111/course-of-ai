// Audits every lesson/step in a real browser: overflow, equal card heights, scroll inside Go deeper.
// Usage: ROOT=/home/claude/course-of-ai CHROMIUM_PATH=... node _handoff/tools/audit.mjs <outdir> [desktop|phone]
import { createRequire } from "node:module";
import { join } from "node:path";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
const root = process.env.ROOT || "/home/claude/course-of-ai";
const require = createRequire(root + "/package.json");
const { chromium } = require("playwright");
const { startServer } = await import(root + "/tests/helpers/server.mjs");
const { buildWeb } = await import(root + "/tests/helpers/build-web.mjs");
const { readCourses } = await import(root + "/scripts/lib/read-courses.mjs");
const PORT = 47912, origin = `http://127.0.0.1:${PORT}`;
const out = process.argv[2]; const mode = process.argv[3] || "desktop"; mkdirSync(out, { recursive: true });
const vp = mode === "phone" ? { width: 390, height: 844 } : { width: 1366, height: 768 };
const dir = await buildWeb(origin, { name: "web-audit" });
const S = await startServer({ port: PORT, webDir: dir });
const all = readCourses(join(root, "courses"));
for (const { course, lessons } of all) {
  await S.db.from("courses").upsert({ ...course, published: true });
  for (const l of lessons) await S.db.from("lessons").upsert({ ...l, has_visual: l.visual != null, visual: l.visual ? JSON.parse(l.visual) : null });
}
const r = await fetch(origin + "/auth/signup", { method: "POST", body: JSON.stringify({ email: "o@example.com", password: "password123" }) });
const j = await r.json();
const owner = { access_token: j.token, user: { id: j.user.id, email: "o@example.com" } };
for (const { course } of all) await S.db.from("enrollments").upsert({ user_id: owner.user.id, course_id: course.id, status: "active" });
for (const { course, lessons } of all)
  for (const l of lessons) await S.db.from("progress").upsert({ user_id: owner.user.id, course_id: course.id, lesson: l.number });
const browser = await chromium.launch({ args: ["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"], executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
await ctx.addInitScript((s) => { localStorage.setItem("fake-session", JSON.stringify(s)); }, owner);
await ctx.route("**/visual/icons/*", (rt) => { const f = join(root, "apps/web/public/visual/icons", new URL(rt.request().url()).pathname.split("/").pop()); return existsSync(f) ? rt.fulfill({ path: f }) : rt.abort(); });
const page = await ctx.newPage();
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
const problems = [], rows = [];
for (const { course, lessons } of all) {
  for (const l of lessons.filter((x) => !process.env.ONLY || process.env.ONLY.split(";").some((g) => { const [c, ns] = g.split(":"); return c === course.id && ns.split(",").map(Number).includes(x.number); })).slice(0, Number(process.env.LIMIT || 999))) {
    await page.goto(`${origin}/learn/${course.id}/${l.number}`);
    try { await page.waitForSelector(".visual h1", { timeout: 8000 }); } catch { problems.push(`${course.id}/${l.number}: no h1 :: ` + (await page.evaluate(() => document.body.innerText.slice(0, 160).replace(/\n/g, " | ")))); continue; }
    await page.waitForTimeout(250);
    const n = await page.locator(".rail button").count();
    for (let k = 0; k < n; k++) {
      await page.locator(".rail button").nth(k).click();
      await page.waitForTimeout(120);
      const m = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const lab = q(".lab")?.getBoundingClientRect(), dp = q(".deeper")?.getBoundingClientRect(), rd = q(".deeper .reader");
        const bad = [...document.querySelectorAll(".visual *")].filter((e) => { if (e.closest("svg") || e.closest("nav") || e.closest("aside")) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1; }).length;
        return { ox: document.documentElement.scrollWidth > innerWidth, labH: lab && Math.round(lab.height), dpH: dp && Math.round(dp.height), rs: rd && rd.scrollHeight, rc: rd && rd.clientHeight, bad, dpTop: dp && Math.round(dp.top), labTop: lab && Math.round(lab.top) };
      });
      rows.push({ c: course.id, l: l.number, s: k + 1, ...m });
      if (m.ox) problems.push(`${course.id}/${l.number} step ${k + 1}: horizontal overflow`);
      if (mode === "desktop" && Math.abs(m.labH - m.dpH) > 2) problems.push(`${course.id}/${l.number} step ${k + 1}: heights differ lab=${m.labH} deeper=${m.dpH}`);
      if (m.bad) problems.push(`${course.id}/${l.number} step ${k + 1}: ${m.bad} elements past right edge`);
    }
  }
}
writeFileSync(join(out, `${mode}-rows.json`), JSON.stringify(rows));
// screenshots: longest-reader step, plus first lesson of each course, last step
const longest = [...rows].sort((a, b) => b.rs - a.rs)[0];
const shots = [[longest.c, longest.l, longest.s, "longest"], ...all.map(({ course }) => [course.id, 1, 1, `first-${course.id}`])];
for (const [c, ln, st, tag] of shots) {
  try { await page.goto(`${origin}/learn/${c}/${ln}`); await page.waitForSelector(".visual h1", { timeout: 10000 }); } catch { console.log("shot skipped", tag); continue; } await page.waitForTimeout(300);
  await page.locator(".rail button").nth(st - 1).click(); await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, `${mode}-${tag}.png`), fullPage: mode === "phone" });
}
// last card
const lastC = all[0].course.id, lastL = 1;
try { await page.goto(`${origin}/learn/${lastC}/${lastL}`); await page.waitForSelector(".visual h1", { timeout: 10000 }); await page.locator(".rail button").last().click(); } catch {}
await page.locator(".next").scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(300);
await page.screenshot({ path: join(out, `${mode}-nextcard.png`) });
console.log(mode, "steps audited:", rows.length, "pageerrors:", errs.length, "problems:", problems.length);
console.log(problems.slice(0, 40).join("\n")); console.log("longest:", JSON.stringify(longest));
await browser.close(); await S.close?.(); process.exit(0);
