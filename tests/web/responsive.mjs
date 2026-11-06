// Responsive test: every page at many device sizes, in headless Chromium.
//   npx playwright install chromium   (once)
//   node tests/web/responsive.mjs [--shots]     (--shots saves screenshots to build/responsive/)
// Checks per page and device: no sideways scrolling, nothing sticking out past the screen edge,
// buttons and links big enough to tap, text not tiny, and the page really showing something.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../helpers/server.mjs";
import { buildWeb } from "../helpers/build-web.mjs";
import { readCourses } from "../../scripts/lib/read-courses.mjs";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SHOTS = process.argv.includes("--shots");
const shotDir = join(root, "build", "responsive");
if (SHOTS) mkdirSync(shotDir, { recursive: true });

const PORT = 47841;
const origin = `http://127.0.0.1:${PORT}`;
const dir = await buildWeb(origin);
const S = await startServer({ port: PORT, webDir: dir });
for (const { course, lessons } of readCourses(join(root, "courses"))) {
  await S.db.from("courses").upsert(course);
  for (const l of lessons) await S.db.from("lessons").upsert(l);
}
await S.db.from("courses").upsert({
  id: "advanced-agents",
  title:
    "Advanced Agents With A Rather Long Course Title To Test Wrapping On Small Phones",
  description:
    "A second course with a longer description so that text has to wrap across several lines.",
  highlights: ["Adv 1", "Adv 2"],
  published: true,
  sort: 2,
  price_cents: 250000,
  currency: "INR",
});
await S.db.from("lessons").upsert({
  course_id: "advanced-agents",
  number: 1,
  title: "Lesson 1: Adv 1",
  header: "# h",
  steps: ["## Step 1\nx"],
  exercise: "e",
  files: {},
});
S.env.ADMIN_EMAILS = "boss@example.com";

async function makeUser(email, enroll) {
  const r = await fetch(origin + "/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password: "password123" }),
  });
  const { token, user } = await r.json();
  for (const course of enroll)
    await fetch(origin + "/api/account", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ action: "enroll", course }),
    });
  return { access_token: token, user };
}
const learner = await makeUser(
  "learner-with-a-fairly-long-email-address@example-company.com",
  ["ai-harness-engineering"],
);
// Every device gets its own admin account, so the admin rate limit (50 calls a minute) is never shared.
let adminCount = 0;
const newAdmin = async () => {
  const email = `boss${++adminCount}@example.com`;
  S.env.ADMIN_EMAILS += `,${email}`;
  return makeUser(email, []);
};
const admin = "admin"; // placeholder: replaced by the device's own admin below
// Some progress so the dashboard shows the resume line, progress bar and locked lessons.
const lid = learner.user.id;
S.db.tables.learner_goals.push({
  user_id: lid,
  course_id: "ai-harness-engineering",
  goal: "A coding agent that fixes failing tests and explains each change.",
  updated_at: new Date().toISOString(),
});
S.db.tables.progress.push({
  user_id: lid,
  course_id: "ai-harness-engineering",
  lesson: 1,
  done_at: new Date().toISOString(),
});
S.db.tables.lesson_state.push({
  user_id: lid,
  course_id: "ai-harness-engineering",
  lesson: 2,
  last_step: 2,
  total_steps: 3,
  updated_at: new Date().toISOString(),
});

// More people for the admin panel: enough to fill two pages of the learner list, in different states.
for (let i = 0; i < 28; i++) {
  const id = `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
  S.db.users.set(id, {
    id,
    email: `person${i}@example.com`,
    password: "x",
    created_at: new Date(Date.now() - i * 86_400_000).toISOString(),
    last_sign_in_at: new Date(Date.now() - i * 3_600_000).toISOString(),
  });
  S.db.tables.enrollments.push({
    user_id: id,
    course_id: "ai-harness-engineering",
    status: i % 9 === 8 ? "revoked" : "active",
    source: i % 5 === 0 ? "manual" : "free",
    payment_id: null,
    created_at: new Date(Date.now() - i * 86_400_000).toISOString(),
  });
  if (i % 3 !== 0)
    S.db.tables.progress.push({
      user_id: id,
      course_id: "ai-harness-engineering",
      lesson: 1,
      done_at: new Date(Date.now() - (i % 20) * 86_400_000).toISOString(),
    });
}
S.db.tables.admin_audit.push({
  id: "11111111-1111-4111-8111-111111111111",
  admin_email: "boss@example.com",
  action: "grant",
  target_user: lid,
  course_id: "ai-harness-engineering",
  detail: {},
  created_at: new Date().toISOString(),
});

// Steps that open an admin tab, the learner panel or the confirm box before the page is measured.
const openTab = (name, wait) => async (page) => {
  await page.getByRole("tab", { name }).click();
  await page.waitForSelector(wait, { timeout: 8000 });
};
const openPanel = async (page) => {
  await openTab("Learners", ".learner-list")(page);
  await page
    .locator(".learner-list .email-text", {
      hasText: "learner-with-a-fairly-long",
    })
    .first()
    .click();
  await page.waitForSelector(".drawer .learner-course", { timeout: 8000 });
};

const PAGES = [
  // The login page. With the test-login switch OFF (the live site) there must be no test button at all.
  {
    name: "login",
    path: "/login",
    session: null,
    expect: ".auth .google",
    act: async (page) => {
      await page.waitForTimeout(400);
      if ((await page.locator(".test-login").count()) !== 0)
        throw new Error("test button shown while switched off");
    },
  },
  // Switch ON: the button shows, is easy to tap, and one click opens the dashboard with every course unlocked.
  {
    name: "login-test-account",
    path: "/login",
    session: null,
    testLogin: true,
    expect: ".auth .test-login",
    act: async (page) => {
      const before = S.testLogin.clicks;
      await page.locator(".auth .test-login").click();
      await page.waitForURL("**/dashboard", { timeout: 8000 });
      await page.waitForSelector(".dash", { timeout: 8000 });
      if (S.testLogin.clicks !== before + 1)
        throw new Error("the server did not get exactly one test login");
      const text = await page.evaluate(() => document.body.innerText);
      for (const title of ["AI Harness Engineering", "Advanced Agents"])
        if (!text.includes(title))
          throw new Error(`"${title}" is not in My courses after test login`);
      if (/Sign in with your Google account/.test(text))
        throw new Error("still on the login form");
      // The test learner already owns everything, so no payment box may ever open for it.
      const razorpay = [];
      page.on(
        "request",
        (r) => /razorpay/i.test(r.url()) && razorpay.push(r.url()),
      );
      await page.goto(origin + "/courses/advanced-agents");
      await page.waitForSelector(".buy-card .buy-btn", { timeout: 8000 });
      const labels = await page.locator(".buy-card .buy-btn").allInnerTexts();
      if (
        labels.some((t) => /buy for/i.test(t)) ||
        (await page.locator('a[href^="/checkout/"]').count())
      )
        throw new Error(
          "a Buy button is shown to the test account: " + labels.join(" | "),
        );
      if (!labels.some((t) => /open in my courses/i.test(t)))
        throw new Error("expected 'Open in My courses'");
      await page.goto(origin + "/checkout/advanced-agents");
      await page.waitForSelector("h1", { timeout: 8000 });
      await page.waitForTimeout(500);
      if (
        !/already have this course/i.test(
          await page.locator("h1").first().innerText(),
        )
      )
        throw new Error("checkout did not say the course is already owned");
      if (await page.getByRole("button", { name: /pay/i }).count())
        throw new Error("checkout still shows a Pay button");
      // Even a hand-made request is refused by the server (HTTP 409), and no payment is created.
      // (payment keys are set only for this check, so the server gets as far as the "already owned" rule)
      S.env.RAZORPAY_KEY_ID = "rzp_test_dummy";
      S.env.RAZORPAY_KEY_SECRET = "dummy-secret";
      const status = await page.evaluate(async () => {
        const r = await fetch("/api/account", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "create_order",
            course: "advanced-agents",
          }),
        });
        return r.status;
      });
      delete S.env.RAZORPAY_KEY_ID;
      delete S.env.RAZORPAY_KEY_SECRET;
      if (status !== 409)
        throw new Error("create_order answered " + status + ", expected 409");
      if (razorpay.length)
        throw new Error("Razorpay was contacted: " + razorpay[0]);
    },
  },
  { name: "landing", path: "/", session: null, expect: ".catalog .card" },
  { name: "privacy", path: "/privacy", session: null, expect: ".doc-head h1" },
  { name: "refund", path: "/refund", session: null, expect: ".doc-head h1" },
  { name: "terms", path: "/terms", session: learner, expect: ".doc-head h1" },
  { name: "dashboard", path: "/", session: learner, expect: ".dash" },
  {
    name: "admin-overview",
    path: "/admin",
    session: admin,
    expect: ".admin .kpis .stat",
  },
  {
    name: "admin-learners",
    path: "/admin",
    session: admin,
    expect: ".admin .kpis",
    act: openTab("Learners", ".learner-list"),
  },
  {
    name: "admin-learner-panel",
    path: "/admin",
    session: admin,
    expect: ".admin .kpis",
    act: openPanel,
  },
  {
    name: "admin-confirm",
    path: "/admin",
    session: admin,
    expect: ".admin .kpis",
    act: async (page) => {
      await openPanel(page);
      await page
        .locator(".drawer .learner-course button", { hasText: "Revoke access" })
        .first()
        .click();
      await page.waitForSelector(".confirm", { timeout: 8000 });
    },
  },
  {
    name: "admin-courses",
    path: "/admin",
    session: admin,
    expect: ".admin .kpis",
    act: openTab("Courses", ".course-head"),
  },
  {
    name: "admin-activity",
    path: "/admin",
    session: admin,
    expect: ".admin .kpis",
    act: openTab("Activity", ".events"),
  },
  {
    name: "profile-menu",
    path: "/",
    session: learner,
    expect: ".dash",
    act: async (page) => {
      await page.locator(".avatar-btn").click();
      await page.waitForSelector(".profile-menu", { timeout: 8000 });
      // On a phone the menu must hold the two links; on a wide screen they stay in the header.
      const phone = (page.viewportSize()?.width ?? 1000) <= 700;
      const shown = await page
        .locator(".profile-menu .menu-nav:visible")
        .count();
      if (phone && shown !== 2)
        throw new Error(`phone menu shows ${shown} links, expected 2`);
      if (!phone && shown !== 0)
        throw new Error(`wide screen menu shows ${shown} links, expected 0`);
      const headerLinks = await page.locator(".who > .link:visible").count();
      if (phone && headerLinks !== 0)
        throw new Error("phone header still shows links");
      // The menu must stay fully on screen.
      const box = await page.locator(".profile-menu").boundingBox();
      const vw = page.viewportSize().width;
      if (box && (box.x < 0 || box.x + box.width > vw + 1))
        throw new Error("profile menu is off screen");
    },
  },
  { name: "contact", path: "/contact", session: null, expect: "main" },
  { name: "faq", path: "/faq", session: null, expect: "main h1" },
  {
    name: "course-detail",
    path: "/courses/ai-harness-engineering",
    session: null,
    expect: "main h1",
  },
  {
    name: "course-detail-paid",
    path: "/courses/advanced-agents",
    session: null,
    expect: ".buy-card .buy-btn",
  },
  {
    name: "course-detail-paid-signed-in",
    path: "/courses/advanced-agents",
    session: learner,
    expect: ".buy-card .buy-btn",
  },
  {
    name: "checkout",
    path: "/checkout/advanced-agents",
    session: learner,
    expect: "main",
  },
  {
    name: "payment-failed",
    path: "/payment/failed",
    session: null,
    expect: "main",
  },
  { name: "purchases", path: "/purchases", session: learner, expect: "main" },
  {
    name: "consent",
    path: "/oauth/consent?client_id=app-1&redirect_uri=http%3A%2F%2F127.0.0.1%3A47833%2F",
    session: learner,
    expect: ".consent",
  },
];

const DEVICES = [
  [
    "Tiny phone 320x568",
    {
      viewport: { width: 320, height: 568 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    },
  ],
  ["iPhone SE", devices["iPhone SE"]],
  ["iPhone 14", devices["iPhone 14"]],
  ["iPhone 14 Pro Max", devices["iPhone 14 Pro Max"]],
  ["Pixel 7", devices["Pixel 7"]],
  ["Galaxy S9+", devices["Galaxy S9+"]],
  ["Phone landscape", devices["iPhone 14 landscape"]],
  [
    "Android 412x915",
    {
      viewport: { width: 412, height: 915 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2.625,
    },
  ],
  ["Pixel 7 landscape", devices["Pixel 7 landscape"]],
  ["iPad Mini", devices["iPad Mini"]],
  ["iPad Mini landscape", devices["iPad Mini landscape"]],
  ["iPad gen 7", devices["iPad (gen 7)"]],
  ["Galaxy Tab S4", devices["Galaxy Tab S4"]],
  ["Galaxy Tab S4 landscape", devices["Galaxy Tab S4 landscape"]],
  ["iPad Pro 11", devices["iPad Pro 11"]],
  ["iPad Pro 11 landscape", devices["iPad Pro 11 landscape"]],
  ["Laptop 1280x720", { viewport: { width: 1280, height: 720 } }],
  ["Desktop 1920x1080", { viewport: { width: 1920, height: 1080 } }],
  ["Ultrawide 2560x1080", { viewport: { width: 2560, height: 1080 } }],
];

// Runs inside the page. Returns the problems it can see.
function inspect(tapMin) {
  const vw = document.documentElement.clientWidth;
  const out = {
    overflowX: document.documentElement.scrollWidth - vw,
    sticking: [],
    small: [],
    tinyText: [],
    empty: false,
  };
  const name = (el) =>
    el.tagName.toLowerCase() +
    (el.className && typeof el.className === "string"
      ? "." + el.className.trim().split(/\s+/).join(".")
      : "");
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return (
      r.width > 0 &&
      r.height > 0 &&
      s.visibility !== "hidden" &&
      s.display !== "none" &&
      s.opacity !== "0"
    );
  };
  // Anything inside a scroll box (a table, a code box) may be wider on purpose.
  const inScroller = (el) => {
    for (
      let p = el.parentElement;
      p && p !== document.body;
      p = p.parentElement
    ) {
      const ox = getComputedStyle(p).overflowX;
      if (
        (ox === "auto" || ox === "scroll" || ox === "hidden") &&
        p.scrollWidth > p.clientWidth + 1
      )
        return true;
      if (ox === "hidden" && p.getBoundingClientRect().right <= vw + 1)
        return true;
    }
    return false;
  };
  for (const el of document.body.querySelectorAll("*")) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (
      (r.right > vw + 1 || r.left < -1) &&
      !inScroller(el) &&
      getComputedStyle(el).position !== "fixed"
    ) {
      out.sticking.push(
        `${name(el)} right=${Math.round(r.right)} left=${Math.round(r.left)}`,
      );
    }
  }
  for (const el of document.querySelectorAll(
    "button, a[href], summary, input, select, [role=tab]",
  )) {
    if (!visible(el)) continue;
    // A checkbox or radio inside a label is tapped through the label, so the label is what counts.
    const r = (
      el.tagName === "INPUT" && el.closest("label") ? el.closest("label") : el
    ).getBoundingClientRect();
    // Inline links inside a sentence are exempt (they are text), as WCAG allows.
    const inline =
      el.tagName === "A" && getComputedStyle(el).display === "inline";
    if (!inline && (r.height < tapMin || r.width < tapMin))
      out.small.push(
        `${name(el)} ${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent || "").trim().slice(0, 20)}"`,
      );
  }
  for (const el of document.body.querySelectorAll(
    "p, li, td, th, span, a, button, label, h1, h2, h3, small, code",
  )) {
    if (!visible(el) || !el.childNodes.length) continue;
    const hasText = [...el.childNodes].some(
      (n) => n.nodeType === 3 && n.textContent.trim(),
    );
    if (hasText && parseFloat(getComputedStyle(el).fontSize) < 12)
      out.tinyText.push(`${name(el)} ${getComputedStyle(el).fontSize}`);
  }
  out.empty = document.body.innerText.trim().length < 20;
  return out;
}

// CHROMIUM_PATH lets a machine use a Chromium it already has (when the Playwright version does not match).
const ONLY = (process.argv.find((a) => a.startsWith("--only=")) || "")
  .slice(7)
  .split(",")
  .filter(Boolean);
if (ONLY.length)
  for (let i = DEVICES.length - 1; i >= 0; i--)
    if (!ONLY.includes(DEVICES[i][0])) DEVICES.splice(i, 1);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
let failures = 0;
const warnings = [];
const summary = [];
const uniq = (a) => [...new Set(a)];

for (const [label, device] of DEVICES) {
  const touch = Boolean(device.hasTouch);
  const tapMin = touch ? 40 : 0; // 44 is the usual guide; 40 allows for rounding. Mouse screens are not checked.
  const context = await browser.newContext(device);
  const deviceAdmin = await newAdmin();
  let deviceBad = 0;
  for (const pg of PAGES) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const session = pg.session === admin ? deviceAdmin : pg.session;
    if (session) {
      await page.addInitScript(
        (s) => localStorage.setItem("fake-session", JSON.stringify(s)),
        session,
      );
    }
    S.testLogin.on = Boolean(pg.testLogin);
    await page.goto(origin + pg.path);
    try {
      await page.waitForSelector(pg.expect, { timeout: 8000 });
    } catch {
      errors.push(`"${pg.expect}" never appeared`);
    }
    if (pg.act) {
      try {
        await pg.act(page);
      } catch (e) {
        errors.push(`step failed: ${e.message.split("\n")[0]}`);
      }
    }
    await page.waitForTimeout(250);
    // Scroll through so every "reveal on scroll" block is shown before we measure.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 30));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(500);
    const r = await page.evaluate(inspect, tapMin);
    const problems = [];
    if (errors.length) problems.push(...errors.map((e) => `error: ${e}`));
    if (r.empty) problems.push("page is empty");
    if (r.overflowX > 1)
      problems.push(
        `sideways scroll: page is ${r.overflowX}px wider than the screen`,
      );
    if (r.sticking.length)
      problems.push(`sticks out: ${uniq(r.sticking).slice(0, 4).join("; ")}`);
    const small = uniq(r.small);
    const tiny = uniq(r.tinyText);
    // On a touch screen a target that is too small to tap is a failure, not a hint.
    if (small.length)
      problems.push(
        `too small to tap (${small.length}): ${small.slice(0, 4).join("; ")}`,
      );
    if (tiny.length)
      warnings.push(
        `${label} / ${pg.name}: text under 12px: ${tiny.slice(0, 3).join("; ")}`,
      );
    if (SHOTS)
      await page.screenshot({
        path: join(
          shotDir,
          `${label.replace(/[^a-z0-9]+/gi, "-")}__${pg.name}.png`,
        ),
        fullPage: true,
      });
    if (problems.length) {
      failures++;
      deviceBad++;
      console.log(
        `  FAIL ${label} / ${pg.name}\n       ${problems.join("\n       ")}`,
      );
    }
    await page.close();
    // The test button signs the browser in with cookies: do not let that leak into the next page.
    if (pg.testLogin) await context.clearCookies();
  }
  summary.push(
    `${deviceBad === 0 ? "ok  " : "FAIL"} ${label} (${context ? PAGES.length : 0} pages)`,
  );
  await context.close();
}
await browser.close();
await S.close();

console.log("\n" + summary.join("\n"));
const w = uniq(warnings);
console.log(`\n${w.length} tap/text warnings${w.length ? ":" : ""}`);
for (const x of w.slice(0, 40)) console.log("  - " + x);
console.log(
  `\n${failures === 0 ? "ALL DEVICES OK" : failures + " page/device combinations FAILED"}`,
);
process.exit(failures === 0 ? 0 : 1);
