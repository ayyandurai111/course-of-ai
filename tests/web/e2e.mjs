// Browser test: real website code in headless Chromium, talking to the real server code.
//   npx playwright install chromium   (once)
//   npm run test:web
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { buildWeb } from "../helpers/build-web.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const PORT = 47832;
const COURSE = "ai-harness-engineering";

let failures = 0,
  passes = 0;
const check = (name, cond, extra = "") => {
  if (cond) {
    passes++;
    console.log(`  ok   ${name}`);
  } else {
    failures++;
    console.log(`  FAIL ${name} ${extra}`);
  }
};
const section = (t) => console.log(`\n${t}`);

const origin = `http://127.0.0.1:${PORT}`;
const dir = await buildWeb(origin);
const S = await startServer({ port: PORT, webDir: dir });
for (const { course, lessons } of readCourses(join(root, "courses"))) {
  await S.db.from("courses").upsert(course);
  for (const l of lessons) await S.db.from("lessons").upsert(l);
}
const lesson = (course_id, n) => ({
  course_id,
  number: n,
  title: `Lesson ${n}: Adv ${n}`,
  header: "# h",
  steps: ["## Step 1\nx"],
  files: {},
});
await S.db.from("courses").upsert({
  id: "advanced-agents",
  title: "Advanced Agents",
  description: "Second course.",
  highlights: ["Adv 1", "Adv 2"],
  published: true,
  sort: 2,
});
await S.db.from("courses").upsert({
  id: "secret-draft",
  title: "Secret Draft Course",
  description: "hidden",
  published: false,
  sort: 3,
});
await S.db.from("lessons").upsert(lesson("advanced-agents", 1));
await S.db.from("lessons").upsert(lesson("advanced-agents", 2));
await S.db.from("lessons").upsert(lesson("secret-draft", 1));

const mcp = async (key, name, args = {}) => {
  const r = await fetch(origin + "/mcp", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  if (r.status !== 200) return { status: r.status };
  const j = await r.json();
  return { status: 200, text: j.result?.content?.[0]?.text ?? "" };
};

const browser = await chromium.launch({
  args: ["--no-sandbox"],
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
});
await context.grantPermissions(["clipboard-read", "clipboard-write"], {
  origin,
});
const page = await context.newPage();
const problems = [];
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
// The negative tests below (a refused Google sign-in) make the browser log
// "Failed to load resource" for the expected 400/403 answers. Those are not bugs.
page.on("console", (m) => {
  if (m.type() === "error" && !/Failed to load resource/.test(m.text()))
    problems.push(`console: ${m.text()}`);
});
const shot = (name) =>
  page.screenshot({
    path: join(root, "build", "test", "screenshots", name + ".png"),
    fullPage: true,
  });

try {
  // ------------------------------------------------------------------ landing
  section("Landing page");
  await page.goto(origin + "/");
  await page.waitForSelector(".st-cc");
  check(
    "the story shows 2 published courses, not the draft",
    (await page.locator(".st-cc").count()) === 2 &&
      !(await page.content()).includes("Secret Draft"),
  );
  check(
    "course title is shown and links to its lessons",
    (await page.locator(".st-cds").innerText()).includes(
      "AI Harness Engineering",
    ) &&
      (
        (await page.locator(".st-cc").first().getAttribute("href")) ?? ""
      ).startsWith("/learn/"),
  );
  check(
    "header links have a scene to land on",
    (await page
      .locator(
        "#courses.st-anchor, #how.st-anchor, #faq.st-anchor, #start.st-anchor",
      )
      .count()) === 4,
  );
  // The sign-in sits in the last scene: press "Start free trial" and the page scrolls there.
  await page.click(".st-c0 .st-btn");
  await page.waitForFunction(
    () => !document.querySelector(".st-su").closest("[inert]"),
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(500);
  check(
    "Google sign-in is visible",
    await page.locator(".auth-inline .google").isVisible(),
  );
  check(
    "Google is the only way to sign in",
    (await page
      .locator('input[type="email"], input[type="password"]')
      .count()) === 0 &&
      (await page.locator(".auth-inline button").count()) === 1,
  );
  await shot("01-landing-desktop");

  // ------------------------------------------------------------------ sign up
  // Sign out lives in the menu that opens from the profile picture.
  const signOut = async () => {
    await page.click(".avatar-btn");
    await page.click("button:has-text('Sign out')");
  };

  section("Sign in with Google");
  // The full-page screenshot above moved the page: go back to the sign-in scene, as a reader would.
  await page.evaluate(() => document.getElementById("start").scrollIntoView());
  await page.waitForTimeout(1500);
  await page.click("button:has-text('Continue with Google')");
  const g = await page.evaluate(() => window.__oauthRequest);
  check(
    "Google button asks our sign-in server to sign in with google",
    g?.provider === "google",
  );
  check(
    "Google sends the learner back to the dashboard",
    g?.redirectTo === origin + "/dashboard",
  );
  await page.waitForSelector("h1:has-text('Start learning')");
  check("signed in and landed on the dashboard", true);
  check(
    "top bar shows only the profile picture, not the name or email",
    (await page.locator(".topnav").innerText())
      .replace(/\s+/g, " ")
      .startsWith("Home Courses Purchases Contact") &&
      !(await page.locator(".topbar").innerText()).includes("durai") &&
      (await page.locator(".avatar-btn").isVisible()),
  );
  check(
    "Sign out is hidden until the picture is clicked",
    (await page.locator(".profile-menu").count()) === 0,
  );
  await page.click(".avatar-btn");
  check(
    "clicking the picture shows the email and Sign out",
    (await page.locator(".profile-menu").innerText()).includes(
      "durai@example.com",
    ) && (await page.locator("button.menu-item").isVisible()),
  );
  await page.keyboard.press("Escape");
  check(
    "Escape closes the menu",
    (await page.locator(".profile-menu").count()) === 0,
  );

  // ------------------------------------------------------------------ dashboard before enrolling
  section("Dashboard before enrolling");
  await page.waitForSelector(".home-card");
  check(
    "both published courses are listed",
    (await page.locator(".home-card").count()) === 2,
  );
  check(
    "draft course is not listed",
    !(await page.content()).includes("Secret Draft"),
  );
  check(
    "2 enroll buttons",
    (await page.locator("button", { hasText: "Enroll" }).count()) === 2,
  );
  check(
    "connect and start sections are locked",
    (await page.locator("section.card.locked").count()) === 1,
  );
  check(
    "there is no API key section any more",
    (await page.locator("section.card", { hasText: "API key" }).count()) === 0,
  );
  check(
    "no lesson list before enrolling",
    (await page.locator(".course details").count()) === 0,
  );
  await shot("02-dashboard-before");

  // ------------------------------------------------------------------ enroll
  section("Enroll");
  await page
    .locator(".course", { hasText: "AI Harness Engineering" })
    .locator("button.primary")
    .click();
  await page.waitForSelector(".badge");
  check(
    "course shows the Enrolled badge",
    (await page.locator(".badge").innerText()) === "Enrolled",
  );
  check(
    "other course still offers enrolling",
    (await page.locator("button", { hasText: "Enroll" }).count()) === 1,
  );
  check(
    "sections are unlocked",
    (await page.locator("section.card.locked").count()) === 0,
  );
  check(
    "progress starts at 0 of 17",
    (await page.locator(".course .progress-text").innerText()).includes(
      "0 of 17",
    ),
  );
  check(
    "the enrolled card is simple: a thumbnail slot, the progress bar and one copy button",
    (await page.locator(".course .mc-thumb").count()) === 1 &&
      (await page.locator(".course .progress").count()) === 1 &&
      (await page.locator(".course .lessons").count()) === 0 &&
      (await page
        .locator(".course button.primary", { hasText: "Start my course" })
        .count()) === 1,
  );

  // ------------------------------------------------------------------ connect (OAuth: no key)
  section("Connect your AI app");
  const connect = page.locator("section.card", {
    hasText: "Connect your AI app",
  });
  const urlBox = (
    await connect.locator(".copybox pre").first().innerText()
  ).trim();
  check(
    "MCP URL is the site address plus /mcp",
    urlBox === `${origin}/mcp`,
    urlBox,
  );
  check(
    "Claude Code tab is first",
    (await connect.locator(".tabs button.on").innerText()).trim() ===
      "Claude Code",
  );
  const snippet = async () =>
    (await connect.locator(".copybox pre").nth(1).innerText()).trim();
  const cc = await snippet();
  check(
    "Claude Code command is just the URL, no key or header",
    cc === `claude mcp add --transport http ai-courses ${urlBox}`,
    cc,
  );
  const labels = await connect.locator(".tabs button").allInnerTexts();
  check(
    "only the five supported AI apps are listed",
    JSON.stringify(labels.map((l) => l.trim())) ===
      JSON.stringify([
        "Claude Code",
        "GitHub Copilot",
        "OpenAI Codex",
        "Cursor",
        "Google Antigravity",
      ]),
    labels.join(", "),
  );
  check(
    "every app tab has an official logo",
    (await connect.locator(".tabs button svg.brand-icon").count()) === 5,
  );
  await connect.locator(".tabs button", { hasText: "GitHub Copilot" }).click();
  check(
    "Copilot config has only type and url",
    JSON.stringify(JSON.parse(await snippet()).servers["ai-courses"]) ===
      JSON.stringify({ type: "http", url: urlBox }),
  );
  await connect.locator(".tabs button", { hasText: "OpenAI Codex" }).click();
  check(
    "Codex config is a TOML block with the url",
    (await snippet()).includes(`url = "${urlBox}"`),
  );
  await connect.locator(".tabs button", { hasText: "Cursor" }).click();
  check(
    "Cursor config has only the url",
    JSON.stringify(JSON.parse(await snippet()).mcpServers["ai-courses"]) ===
      JSON.stringify({ url: urlBox }),
  );
  await connect
    .locator(".tabs button", { hasText: "Google Antigravity" })
    .click();
  check(
    "Antigravity config has only serverUrl",
    JSON.stringify(JSON.parse(await snippet()).mcpServers["ai-courses"]) ===
      JSON.stringify({ serverUrl: urlBox }),
  );
  check(
    "no API key wording anywhere on the page",
    !/API key|Authorization|Bearer|hc_/.test(
      await page.locator("main").innerText(),
    ),
  );
  await shot("03-dashboard-enrolled");

  // ------------------------------------------------------------------ the sign-in token works
  section("A signed-in token works against the MCP server");
  const token = await page.evaluate(
    () => JSON.parse(localStorage.getItem("fake-session")).access_token,
  );
  const lc = await mcp(token, "my_courses");
  check(
    "my_courses shows only the enrolled course",
    lc.status === 200 &&
      lc.text.includes("ai-harness-engineering:") &&
      !lc.text.includes("advanced-agents") &&
      !lc.text.includes("Secret"),
  );
  check(
    "a wrong token is refused",
    (await mcp(token + "x", "my_courses")).status === 401,
  );
  check(
    "an old-style hc_ key is refused",
    (await mcp("hc_" + "a".repeat(43), "my_courses")).status === 401,
  );

  // ------------------------------------------------------------------ progress
  section("Goal and progress show on the website");
  const early = await mcp(token, "open_lesson", { course: COURSE, lesson: 2 });
  check(
    "lesson 2 is closed until the learner has a goal",
    early.text.includes("introduction is not done"),
  );
  await mcp(token, "set_dream_agent", {
    course: COURSE,
    goal: "A coding agent that fixes my failing tests",
  });
  await page.reload();
  await page.waitForSelector(".badge");
  check(
    "the card shows the learner's goal",
    (await page.locator(".course .goal").first().innerText()).includes(
      "A coding agent that fixes my failing tests",
    ),
  );

  check(
    "lesson 2 stays locked until lesson 1 (the introduction) is finished",
    (
      await mcp(token, "open_lesson", { course: COURSE, lesson: 2 })
    ).text.includes('Finish "Introduction" first'),
  );
  await mcp(token, "mark_done", { course: COURSE, lesson: 1 });
  await mcp(token, "mark_done", { course: COURSE, lesson: 2 });
  const jump = await mcp(token, "open_lesson", { course: COURSE, lesson: 5 });
  check(
    "lesson 5 is refused while lessons 3 and 4 are not done",
    JSON.stringify(jump).includes("is locked"),
  );
  await mcp(token, "mark_done", { course: COURSE, lesson: 3 });
  await page.reload();
  await page.waitForSelector(".badge");
  check(
    "progress 3 of 17 (18%) with a bar",
    (await page.locator(".course .progress-text").first().innerText()).includes(
      "3 of 17",
    ) &&
      (await page
        .locator(".course .progress")
        .first()
        .getAttribute("aria-valuenow")) === "18",
  );
  check(
    "the card says what is up next",
    (await page.locator(".course .progress-text").first().innerText()).includes(
      "up next",
    ),
  );
  await shot("04-progress");

  // ------------------------------------------------------------------ resume
  section("Resume where the learner stopped");
  await mcp(token, "open_lesson", { course: COURSE, lesson: 4, step: 2 });
  await page.reload();
  await page.waitForSelector(".badge");
  check(
    "the card says where to continue",
    (await page.locator(".course .resume-line").first().innerText()).includes(
      "step 2 of",
    ),
  );
  await shot("04b-resume");

  // ------------------------------------------------------------------ admin
  section("Admin page");
  check(
    "no admin link for a normal learner",
    (await page.locator("a[href='/admin']").count()) === 0,
  );
  await page.goto(origin + "/admin");
  await page.waitForSelector("h1:has-text('learning')");
  check(
    "a normal learner never sees the admin page",
    (await page.locator(".admin").count()) === 0,
  );
  check(
    "a normal learner is sent back to /",
    new URL(page.url()).pathname === "/",
  );
  S.env.ADMIN_EMAILS = "durai@example.com";
  await page.goto(origin + "/");
  await page.waitForSelector("a[href='/admin']");
  check("the admin sees a link on the dashboard", true);
  await page.click("a[href='/admin']");
  await page.waitForSelector(".admin .funnel");
  const adminText = await page.locator(".admin").innerText();
  check(
    "admin sees the totals",
    (await page.locator(".admin .stat").count()) === 4,
  );
  check(
    "admin sees each lesson in the funnel",
    (await page.locator(".admin .funnel li").count()) >= 14,
  );
  check(
    "admin sees the learner and where they stopped",
    adminText.includes("durai@example.com") &&
      adminText.includes("lesson 4, step 2"),
  );
  await shot("04c-admin");
  S.env.ADMIN_EMAILS = "boss@example.com";
  await page.goto(origin + "/");
  await page.waitForSelector(".badge");

  // ------------------------------------------------------------------ second course
  section("Second course");
  await page
    .locator(".course", { hasText: "Advanced Agents" })
    .locator("button.primary")
    .click();
  await page.waitForFunction(
    () => document.querySelectorAll(".badge").length === 2,
  );
  const lc2 = await mcp(token, "my_courses");
  check(
    "same login now sees both courses",
    lc2.text.includes("ai-harness-engineering:") &&
      lc2.text.includes("advanced-agents:"),
  );
  check(
    "first course progress is unchanged",
    lc2.text.includes("[3 of 17 lessons done]"),
  );

  // ------------------------------------------------------------------ sign out / in
  section("Sign out and log in");
  await signOut();
  await page.waitForSelector(".card.auth");
  check(
    "back on the landing page",
    (await page.locator("h1", { hasText: "My learning" }).count()) === 0,
  );
  await page.click("button:has-text('Continue with Google')");
  await page.waitForSelector(".badge");
  check(
    "logged back in: both enrollments are still there",
    (await page.locator(".badge").count()) === 2,
  );

  // ------------------------------------------------------------------ OAuth consent page
  section("OAuth consent page (connecting an AI app)");
  await page.goto(
    origin +
      "/oauth/consent?client_id=app-1&redirect_uri=" +
      encodeURIComponent(origin + "/"),
  );
  await page.waitForSelector(".consent");
  const consentText = await page.locator(".consent").innerText();
  check(
    "asks the logged-in learner to allow the app",
    consentText.includes("Test AI App"),
  );
  check(
    "shows which account is used",
    consentText.includes("durai@example.com"),
  );
  await page.click(".consent button:has-text('Allow')");
  await page.waitForURL("**/?oauth=allowed");
  check("Allow sends the browser on to the app", true);
  await page.goto(
    origin +
      "/oauth/consent?client_id=app-1&redirect_uri=" +
      encodeURIComponent(origin + "/"),
  );
  await page.click(".consent button:has-text('Deny')");
  await page.waitForURL("**/?oauth=denied");
  check("Deny sends the browser on with a refusal", true);
  await page.goto(
    origin +
      "/oauth/consent?client_id=nope&redirect_uri=" +
      encodeURIComponent(origin + "/"),
  );
  await page.waitForSelector("main .error");
  check("an unknown request shows an error", true);
  await page.goto(origin + "/");
  await page.waitForSelector("h1:has-text('learning')");

  // ------------------------------------------------------------------ errors
  section("Errors and edge cases");
  await signOut();
  await page.waitForSelector(".card.auth");
  await page.evaluate(() => localStorage.setItem("google-fail", "1"));
  await page.click("button:has-text('Continue with Google')");
  await page.waitForSelector(".card.auth .error");
  check(
    "a refused Google sign-in shows an error",
    (await page.locator(".card.auth .error").innerText()).includes("cancelled"),
  );
  await page.evaluate(() => localStorage.removeItem("google-fail"));

  // ------------------------------------------------------------------ small screens and dark mode
  section("Small screen and dark mode");
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  await page.waitForSelector(".home-card");
  check(
    "dashboard has no sideways scrolling on a phone",
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  );
  check(
    "top bar 'My courses' stays on one line on a phone",
    (await page
      .locator(".topbar .link")
      .evaluate((el) => el.getBoundingClientRect().height)) < 30,
  );
  await page.click(".avatar-btn");
  check(
    "account menu fits inside the phone screen",
    await page.locator(".profile-menu").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.left >= 0 && r.right <= window.innerWidth;
    }),
  );
  await page.keyboard.press("Escape");
  await shot("05-dashboard-mobile");
  await signOut();
  await page.waitForSelector(".st-cc");
  check(
    "landing page has no sideways scrolling on a phone",
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  );
  await shot("06-landing-mobile");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForTimeout(200);
  const bg = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  check("dark mode changes the background", bg !== "rgb(250, 248, 244)", bg);
  await shot("07-landing-dark");

  section("Browser console");
  check(
    "no JavaScript errors in the whole run",
    problems.length === 0,
    JSON.stringify(problems.slice(0, 3)),
  );
} catch (e) {
  failures++;
  console.log("\nTEST CRASHED:", e.message);
  await shot("crash").catch(() => {});
} finally {
  await browser.close();
  await S.close();
}
console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
