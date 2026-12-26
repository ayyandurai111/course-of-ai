// Looks at the last "build with your AI teacher" card and the dashboard #connect page (phone + desktop).
// Usage: ROOT=<proj> CHROMIUM_PATH=... node _handoff/tools/probe-connect.mjs <outdir>
import { createRequire } from "node:module";
import { join } from "node:path";
import { existsSync, mkdirSync } from "node:fs";
const root = process.env.ROOT || "/home/claude/course-of-ai";
const require = createRequire(root + "/package.json");
const { chromium } = require("playwright");
const { startServer } = await import(root + "/tests/helpers/server.mjs");
const { buildWeb } = await import(root + "/tests/helpers/build-web.mjs");
const { readCourses } = await import(root + "/scripts/lib/read-courses.mjs");
const PORT = 47914, origin = `http://127.0.0.1:${PORT}`;
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const dir = await buildWeb(origin, { name: "web-connect" });
const S = await startServer({ port: PORT, webDir: dir });
const all = readCourses(join(root, "courses"));
for (const { course, lessons } of all) {
  await S.db.from("courses").upsert({ ...course, published: true });
  for (const l of lessons) await S.db.from("lessons").upsert({ ...l, has_visual: l.visual != null, visual: l.visual ? JSON.parse(l.visual) : null });
}
const r = await fetch(origin + "/auth/signup", { method: "POST", body: JSON.stringify({ email: "o@example.com", password: "password123" }) });
const j = await r.json();
const owner = { access_token: j.token, user: { id: j.user.id, email: "o@example.com" } };
for (const { course, lessons } of all) {
  await S.db.from("enrollments").upsert({ user_id: owner.user.id, course_id: course.id, status: "active" });
  for (const l of lessons) await S.db.from("progress").upsert({ user_id: owner.user.id, course_id: course.id, lesson: l.number });
}
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"], executablePath: process.env.CHROMIUM_PATH || undefined });
async function run(name, vp, fn) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  await ctx.addInitScript((s) => { localStorage.setItem("fake-session", JSON.stringify(s)); }, owner);
  await ctx.route("**/visual/icons/*", (rt) => { const f = join(root, "apps/web/public/visual/icons", new URL(rt.request().url()).pathname.split("/").pop()); return existsSync(f) ? rt.fulfill({ path: f }) : rt.abort(); });
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await fn(page);
  const over = await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => { if (e.closest("svg")) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1; }).slice(0, 6).map((e) => e.tagName + "." + String(e.className).slice(0, 30) + " right=" + Math.round(e.getBoundingClientRect().right)));
  console.log(name, "overflow:", JSON.stringify(over), "errors:", JSON.stringify(errs), "vw:", vp.width, "scrollW:", await page.evaluate(() => document.documentElement.scrollWidth));
  await ctx.close();
}
const phone = { width: 390, height: 844 }, desk = { width: 1366, height: 768 };
for (const [tag, vp] of [["phone", phone], ["desk", desk]]) {
  await run(tag + "-lastcard", vp, async (page) => {
    await page.goto(origin + "/learn/rag-systems/2"); await page.waitForSelector(".visual h1"); await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector(".next").scrollIntoView({ block: "center" })); await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/${tag}-lastcard.png` });
    console.log(tag, "next card text:", (await page.locator(".next").innerText()).replace(/\n+/g, " | ").slice(0, 220));
  });
  await run(tag + "-connect", vp, async (page) => {
    await page.goto(origin + "/dashboard#connect"); await page.waitForSelector("h1"); await page.waitForTimeout(700);
    console.log(tag, "h1:", await page.locator("h1").first().innerText(), "| has Connect your AI app:", await page.getByText("Connect your AI app").count());
    await page.screenshot({ path: `${out}/${tag}-connect.png`, fullPage: true });
  });
}
await browser.close(); await S.close?.(); process.exit(0);
