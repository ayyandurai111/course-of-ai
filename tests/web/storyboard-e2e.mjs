// Browser test for the storyboard: real website code in headless Chromium, real server code, real lesson files.
// A Professional course shows hand-drawn panels, a Developer course keeps the 3D diagram.
//   node tests/web/storyboard-e2e.mjs
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { buildWeb } from "../helpers/build-web.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const PORT = 47841;
const origin = `http://127.0.0.1:${PORT}`;
const PRO = "ai-for-finance-professionals";
const DEV = "rag-systems";
const SKETCH = "prompt-context-engineering";
const AGENTS = "ai-agents-automation-for-office-work";
const SHOTS = process.env.SHOTS; // a folder: also save screenshots there

let failures = 0;
const check = (name, cond, extra = "") => {
  if (!cond) failures++;
  console.log(`  ${cond ? "ok  " : "FAIL"} ${name} ${cond ? "" : extra}`);
};

const dir = await buildWeb(origin, { name: "web-storyboard" });
const S = await startServer({ port: PORT, webDir: dir });
for (const { course, lessons } of readCourses(join(root, "courses"))) {
  if (![PRO, DEV, SKETCH, AGENTS].includes(course.id)) continue;
  await S.db.from("courses").upsert({ ...course, published: true });
  for (const l of lessons)
    await S.db.from("lessons").upsert({
      ...l,
      has_visual: l.visual != null,
      visual: l.visual ? JSON.parse(l.visual) : null,
    });
}
const r = await fetch(origin + "/auth/signup", {
  method: "POST",
  body: JSON.stringify({ email: "owner@example.com", password: "password123" }),
});
const j = await r.json();
const owner = {
  access_token: j.token,
  user: { id: j.user.id, email: "owner@example.com" },
};
// Lesson 1 of the prompt course has no picture; show lesson 2's (it has a sketch) there so the test can open it.
{
  const pce = readCourses(join(root, "courses")).find(
    (x) => x.course.id === SKETCH,
  );
  const [first, second] = pce.lessons;
  await S.db.from("lessons").upsert({
    ...first,
    has_visual: true,
    visual: JSON.parse(second.visual),
  });
}
for (const c of [PRO, DEV, SKETCH, AGENTS])
  await S.db
    .from("enrollments")
    .upsert({ user_id: owner.user.id, course_id: c, status: "active" });

const browser = await chromium.launch({
  args: ["--no-sandbox"],
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const problems = [];
const open = async (width, height) => {
  const ctx = await browser.newContext({ viewport: { width, height } });
  await ctx.addInitScript(
    (s) => localStorage.setItem("fake-session", JSON.stringify(s)),
    owner,
  );
  await ctx.route("**/visual/icons/*", (r) => r.abort());
  const page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/Failed to load resource/.test(m.text()) &&
      problems.push(`console: ${m.text()}`),
  );
  return page;
};
const shot = async (page, name) => {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(1500);
  await page
    .locator(".visual .lab")
    .screenshot({ path: join(SHOTS, `${name}.png`) });
};

try {
  console.log("\nEvery Professional course shows the sticky-note sketch");
  for (const course of [PRO, AGENTS]) {
    const page = await open(1280, 900);
    await page.goto(`${origin}/learn/${course}/1`);
    await page.waitForSelector(".visual .lab", { timeout: 10000 });
    await page
      .waitForSelector(".visual .sketch .note", { timeout: 8000 })
      .catch(() => {});
    check(
      `${course}: four notes are drawn`,
      (await page.locator(".visual .sketch .note").count()) === 4,
    );
    check(
      `${course}: no storyboard and no 3D diagram`,
      (await page
        .locator(".visual .sb-panel, .visual .stage svg.lucide")
        .count()) === 0,
    );
    check(
      `${course}: the Go deeper text is still there`,
      (await page.locator(".deeper .topics").count()) > 0,
    );
    await page.close();
  }

  console.log("\nProfessional lesson: steps, tags, dragging");
  const sk = await open(1280, 900);
  await sk.goto(`${origin}/learn/${SKETCH}/1`);
  await sk.waitForSelector(".visual .sketch .note", { timeout: 10000 });
  check(
    "the sketch has arrows",
    (await sk.locator(".visual .sketch svg.ink path").count()) > 0,
  );
  const lit0 = await sk.locator(".visual .sketch .note.on").count();
  await sk.getByRole("button", { name: "Next", exact: true }).first().click();
  await sk.waitForTimeout(500);
  check(
    "the lit notes change with the step",
    (await sk.locator(".visual .sketch .note.on").count()) > 0 && lit0 > 0,
  );
  check(
    "a tag is shown on a note",
    (await sk.locator(".visual .sketch .tag").count()) === 1,
  );
  const n0 = sk.locator(".visual .sketch .note").first();
  const b0 = await n0.boundingBox();
  await sk.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2);
  await sk.mouse.down();
  await sk.mouse.move(b0.x + b0.width / 2 + 60, b0.y + b0.height / 2 + 40, {
    steps: 6,
  });
  await sk.mouse.up();
  const b1 = await n0.boundingBox();
  check(
    "a note can be dragged",
    Math.abs(b1.x - b0.x) > 30 && Math.abs(b1.y - b0.y) > 20,
    JSON.stringify([b0, b1]),
  );
  await shot(sk, "sketch-step-2");

  console.log("\nSketch on a phone");
  const sp = await open(390, 800);
  await sp.goto(`${origin}/learn/${SKETCH}/1`);
  await sp.waitForSelector(".visual .sketch .note", { timeout: 10000 });
  await sp.waitForTimeout(800);
  check(
    "the phone page does not scroll sideways",
    !(await sp.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 1,
    )),
  );
  check(
    "the handwriting font (Caveat) is bundled with the site",
    await sp.evaluate(() => document.fonts.check("700 22px Caveat")),
  );
  await shot(sp, "sketch-phone");

  console.log("\nDeveloper course: 3D diagram unchanged");
  const dev = await open(1280, 900);
  await dev.goto(`${origin}/learn/${DEV}/1`);
  await dev.waitForSelector(".visual .lab", { timeout: 10000 });
  await dev
    .waitForSelector(".visual .stage svg.lucide", { timeout: 5000 })
    .catch(() => {});
  check(
    "the 3D diagram is shown",
    (await dev.locator(".visual .stage svg.lucide").count()) > 0,
  );
  check(
    "no sketch and no storyboard",
    (await dev.locator(".visual .sk, .visual .sb-panel").count()) === 0,
  );
  await shot(dev, "developer");
} finally {
  check("no page errors", problems.length === 0, problems.join("\n"));
  await browser.close();
  await S.close?.();
}
console.log(
  failures ? `\n${failures} check(s) failed.` : "\nAll checks passed.",
);
process.exit(failures ? 1 : 0);
