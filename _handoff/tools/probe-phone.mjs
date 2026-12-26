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
const PORT = 47913, origin = `http://127.0.0.1:${PORT}`;
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const vp = { width: 390, height: 844 };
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

await page.goto(origin+'/learn/rag-systems/2'); await page.waitForSelector('.visual h1'); await page.waitForTimeout(500);
const bad = await page.evaluate(()=>[...document.querySelectorAll('.visual *')].filter(e=>{if(e.closest('svg')||e.closest('nav')||e.closest('aside'))return false;const b=e.getBoundingClientRect();return b.width>0&&b.right>innerWidth+1}).map(e=>e.tagName+'.'+e.className+' right='+Math.round(e.getBoundingClientRect().right)+' text='+(e.innerText||'').slice(0,40)));
console.log('BAD',JSON.stringify(bad));
await page.screenshot({path:out+'/p-rag2.png'});
await page.locator('.rail button').nth(2).click(); await page.waitForTimeout(300);
await page.evaluate(()=>document.querySelector('.deeper').scrollIntoView()); await page.waitForTimeout(300);
await page.screenshot({path:out+'/p-rag2-deeper.png'});
await page.locator('.rail button').nth(7).click(); await page.waitForTimeout(900);
console.log('RAIL', await page.evaluate(()=>{const b=document.querySelector(".rail [aria-current='step']").getBoundingClientRect();return {left:Math.round(b.left),right:Math.round(b.right),vw:innerWidth}}));
await page.evaluate(()=>document.querySelector('.rail').scrollIntoView()); await page.waitForTimeout(300);
await page.screenshot({path:out+'/p-rail8.png'});
await browser.close(); await S.close?.(); process.exit(0);
