import { createRequire } from "node:module";
import { join } from "node:path";
import { existsSync, mkdirSync } from "node:fs";
const root = process.env.ROOT || "/home/claude/proj/course-of-ai";
const require = createRequire(root + "/package.json");
const { chromium } = require("playwright");
const { startServer } = await import(root + "/tests/helpers/server.mjs");
const { buildWeb } = await import(root + "/tests/helpers/build-web.mjs");
const { readCourses } = await import(root + "/scripts/lib/read-courses.mjs");
const PORT = 47911, origin = `http://127.0.0.1:${PORT}`, COURSE = "rag-systems";
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const dir = await buildWeb(origin, { name: "web-shot" });
const S = await startServer({ port: PORT, webDir: dir });
for (const { course, lessons } of readCourses(join(root, "courses"))) {
  if (course.id !== COURSE) continue;
  await S.db.from("courses").upsert({ ...course, published: true });
  for (const l of lessons) await S.db.from("lessons").upsert({ ...l, has_visual: l.visual != null, visual: l.visual ? JSON.parse(l.visual) : null });
}
const r = await fetch(origin + "/auth/signup", { method: "POST", body: JSON.stringify({ email: "o@example.com", password: "password123" }) });
const j = await r.json();
const owner = { access_token: j.token, user: { id: j.user.id, email: "o@example.com" } };
await S.db.from("enrollments").upsert({ user_id: owner.user.id, course_id: COURSE, status: "active" });
const browser = await chromium.launch({ args: ["--no-sandbox"], executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [name, vp] of [["desktop", { width: 1366, height: 768 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  await ctx.addInitScript((s) => localStorage.setItem("fake-session", JSON.stringify(s)), owner);
  await ctx.route("**/visual/icons/*", (rt) => { const f = join(root, "apps/web/public/visual/icons", new URL(rt.request().url()).pathname.split("/").pop()); return existsSync(f) ? rt.fulfill({ path: f }) : rt.abort(); });
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(`${origin}/learn/${COURSE}`);
  await page.waitForSelector(".visual h1");
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${name}-fullpage.png`, fullPage: true });
  console.log(name, "errors:", errs, "overflowX:", await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  await ctx.close();
}
await browser.close(); await S.close?.(); process.exit(0);
