// Browser test for the visual lessons: real website code in headless Chromium, real server code, real lesson files.
//   npm run test:web:visual
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { buildWeb } from "../helpers/build-web.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const PORT = 47833;
const origin = `http://127.0.0.1:${PORT}`;
const COURSE = "rag-systems";

let failures = 0;
const check = (name, cond, extra = "") => {
  if (!cond) failures++;
  console.log(`  ${cond ? "ok  " : "FAIL"} ${name} ${cond ? "" : extra}`);
};

const dir = await buildWeb(origin, { name: "web-visual" });
const S = await startServer({ port: PORT, webDir: dir });
for (const { course, lessons } of readCourses(join(root, "courses"))) {
  if (course.id !== COURSE) continue;
  await S.db.from("courses").upsert({ ...course, published: true });
  // The real database computes has_visual and parses the JSON column; the in-memory test database does neither.
  for (const l of lessons)
    await S.db.from("lessons").upsert({
      ...l,
      has_visual: l.visual != null,
      visual: l.visual ? JSON.parse(l.visual) : null,
    });
}

// Two learners: one owns the course, one is only on the free trial.
const signup = async (email) => {
  const r = await fetch(origin + "/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password: "password123" }),
  });
  const j = await r.json();
  return { access_token: j.token, user: { id: j.user.id, email } };
};
const owner = await signup("owner@example.com");
const trial = await signup("trial@example.com");
await S.db
  .from("enrollments")
  .upsert({ user_id: owner.user.id, course_id: COURSE, status: "active" });

const browser = await chromium.launch({
  args: ["--no-sandbox"],
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const problems = [];
const open = async (session) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  if (session)
    await ctx.addInitScript(
      (s) => localStorage.setItem("fake-session", JSON.stringify(s)),
      session,
    );
  await ctx.route("**/visual/icons/*", (r) => {
    const f = join(
      root,
      "apps",
      "web",
      "public",
      "visual",
      "icons",
      new URL(r.request().url()).pathname.split("/").pop(),
    );
    return existsSync(f) ? r.fulfill({ path: f }) : r.abort();
  });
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

try {
  console.log("\nA learner who owns the course");
  const page = await open(owner);
  await page.goto(`${origin}/learn/${COURSE}`);
  await page
    .waitForSelector(".visual .lesson", { timeout: 8000 })
    .catch(async (e) => {
      console.log(
        (await page.locator("body").innerText()).slice(0, 600),
        problems,
      );
      throw e;
    });
  check(
    "the sidebar lists all 27 lessons",
    (await page.locator(".visual .lesson").count()) === 27,
  );
  await page.waitForSelector(".visual h1");
  check(
    "lesson 1 opens by itself",
    (await page.locator(".visual h1").innerText()).includes("What is RAG"),
  );
  check(
    "a lesson not reached yet is disabled",
    await page.locator(".visual .lesson").nth(2).isDisabled(),
  );
  // The diagram draws its icons as inline lucide SVGs (no image files).
  const drawn = await page.locator(".visual .stage svg.lucide").count();
  check("the diagram shows icons", drawn > 0, String(drawn));
  // Every icon key used by any lesson must be in the diagram's ICONS map (an unknown key would show a "?").
  const iso = readFileSync(
    join(root, "apps", "web", "src", "features", "visual", "IsoDiagram.tsx"),
    "utf8",
  );
  const known = new Set(
    [
      ...iso
        .match(/const ICONS[^{]*\{([\s\S]*?)\n\};/)[1]
        .matchAll(/^\s*(\w+):/gm),
    ].map((m) => m[1]),
  );
  const unknown = [];
  for (const { course, lessons } of readCourses(join(root, "courses")))
    for (const l of lessons)
      if (l.visual)
        for (const n of Object.values(JSON.parse(l.visual).N))
          if (!known.has(n[2]))
            unknown.push(`${course.id}/${l.number}:${n[2]}`);
  check(
    "every icon key in every lesson has an icon",
    known.size > 5 && unknown.length === 0,
    JSON.stringify(unknown.slice(0, 5)),
  );
  const steps = await page.locator(".visual .step small").first().innerText();
  const total = Number(steps.match(/of (\d+)/i)[1]);
  for (let i = 1; i < total; i++)
    await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.waitForSelector(".visual .quiz");
  check("the quiz appears at the last step", true);
  check(
    "the build card sends the learner to the MCP connect page",
    (await page.locator(".visual .next a.btn").first().getAttribute("href")) ===
      "/dashboard#connect",
  );
  await page.screenshot({
    path: join(root, "build", "test", "screenshots", "visual-lesson.png"),
    fullPage: true,
  });
  // Answer every question right the first time: read the answers from the server's own copy.
  const open1 = await page.evaluate(async () => {
    const r = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "visual_open",
        course: "rag-systems",
        lesson: 1,
      }),
    });
    return r.json();
  });
  for (let k = 0; k < open1.visual.Q.length; k++)
    await page
      .locator(".visual .quiz .card")
      .nth(k)
      .getByRole("button", {
        name: open1.visual.Q[k].o[open1.visual.Q[k].ok],
        exact: true,
      })
      .click();
  await page.waitForSelector('.visual .quiz p.ok:has-text("Done")');
  await page.waitForSelector(".visual .lesson.is-done");
  const { data: saved } = await S.db.from("visual_progress").select("*");
  check(
    "the result is saved on the server",
    saved.length === 1 && saved[0].score === open1.visual.Q.length,
    JSON.stringify(saved),
  );
  check(
    "watching a visual does not finish the lesson",
    ((await S.db.from("progress").select("*")).data ?? []).length === 0,
  );

  await page.waitForFunction(
    () => !document.querySelectorAll(".visual .lesson")[1].disabled,
  );
  check("finishing the quiz opens the next visual lesson", true);
  await page.waitForSelector(".visual .quiz .up-next button:not([disabled])");
  check("Next lesson sits under the finished quiz", true);
  check(
    "the MCP banner has no Next lesson button",
    (await page.locator(".visual aside.next button").count()) === 0,
  );

  console.log("\nThe dashboard");
  await page.goto(`${origin}/dashboard`);
  await page.waitForSelector("text=Continue watching");
  check("an owned course with visuals links to them", true);
  await page.close();

  console.log("\nContinue where you stopped");
  const back = await open(owner);
  await back.goto(`${origin}/learn/${COURSE}/1`);
  await back.waitForSelector(".visual .step small");
  await back.getByRole("button", { name: "Back", exact: true }).click();
  await back.getByRole("button", { name: "Back", exact: true }).click();
  const left = await back.locator(".visual .step small").first().innerText();
  await back.goto(`${origin}/dashboard`); // leaving at once must still save
  await back.waitForSelector("text=Continue watching");
  check(
    "the dashboard shows the visual place",
    /, step \d+ of \d+/.test(
      await back
        .locator(".home-card", { hasText: "Visual lesson" })
        .first()
        .innerText(),
    ),
  );
  await back.screenshot({ path: "/tmp/home-desktop.png", fullPage: true });
  await back.setViewportSize({ width: 390, height: 844 });
  await back.screenshot({ path: "/tmp/home-phone.png" });
  check(
    "no sideways scrolling on a phone",
    await back.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  await back.setViewportSize({ width: 1280, height: 800 });
  await back.goto(`${origin}/learn/${COURSE}`);
  await back.waitForSelector(".visual .step small");
  check(
    "opening the course again continues at the same step",
    (await back.locator(".visual .step small").first().innerText()) === left,
    left,
  );
  await back.goto(`${origin}/courses/${COURSE}`);
  await back.waitForSelector(".visual .lesson");
  check(
    "the old course page address opens the lessons",
    back.url().includes("/learn/"),
  );
  await back.close();

  console.log("\nA free-trial learner");
  const t = await open(trial);
  const leaked = [];
  t.on("response", async (r) => {
    if (r.url().endsWith("/api/account") && r.request().method() === "POST") {
      const txt = await r.text().catch(() => "");
      if (txt.includes('"S":[')) leaked.push(r.request().postData());
    }
  });
  await t.goto(`${origin}/learn/${COURSE}/3`);
  await t.waitForSelector(".visual [role=alert]");
  check(
    "a paid lesson shows the enroll message",
    (await t.locator(".visual [role=alert]").innerText()).includes(
      "not part of the free trial",
    ),
  );
  check(
    "the visual of a closed lesson never reaches the browser",
    !leaked.some((p) => p.includes('"lesson":3')),
  );
  check(
    "a closed lesson is disabled in the sidebar",
    await t.locator(".visual .lesson").nth(2).isDisabled(),
  );
  // Finish both free lessons: the second one ends with the plans message.
  const solve = async (n) => {
    await t.goto(`${origin}/learn/${COURSE}/${n}`);
    await t.waitForSelector(".visual .step small");
    for (let k = 0; k < 60; k++) {
      const next = t.getByRole("button", { name: "Next", exact: true });
      if (await next.isDisabled()) break;
      await next.click();
    }
    const v = await t.evaluate(
      async ([course, lesson]) =>
        (
          await fetch("/api/account", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "visual_open", course, lesson }),
          })
        ).json(),
      [COURSE, n],
    );
    for (let k = 0; k < v.visual.Q.length; k++)
      await t
        .locator(".visual .quiz .card")
        .nth(k)
        .getByRole("button", {
          name: v.visual.Q[k].o[v.visual.Q[k].ok],
          exact: true,
        })
        .click();
  };
  await solve(1);
  await t.locator(".visual .up-next button:not([disabled])").click();
  check("Next lesson moves to lesson 2", true);
  await solve(2);
  await t.waitForSelector(".visual .up-next .upsell");
  check(
    "after the free lessons the Next button is disabled",
    await t.locator(".visual .up-next button").isDisabled(),
  );
  check(
    "and the plans link is offered",
    (await t.locator(".visual .up-next a.see-plans").getAttribute("href")) ===
      "/pricing",
  );
  await t.setViewportSize({ width: 390, height: 844 });
  await t.locator(".visual .scrim").click({ position: { x: 370, y: 400 } });
  await t.locator(".visual .up-next").scrollIntoViewIfNeeded();
  await t.screenshot({ path: "/tmp/upsell.png" });
  await t.close();

  console.log("\nA visitor who is not signed in");
  const v = await open(null);
  await v.goto(`${origin}/learn/${COURSE}/1`);
  await v.waitForSelector("text=Log in to see your lesson");
  check(
    "is asked to log in, and sees no lesson",
    (await v.locator(".visual").count()) === 0,
  );
} finally {
  await browser.close();
  await S.close?.();
}
check("no browser errors", problems.length === 0, problems.join(" | "));
console.log(failures ? `\n${failures} FAILED` : "\nall passed");
process.exit(failures ? 1 : 0);
