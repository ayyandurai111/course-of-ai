// The share card of a course page (server/coursePage.ts): real code on real SQLite, with the real index.html.
//   npm run test:payments
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import {
  handleCoursePage,
  handleSitemap,
  injectCourseMeta,
  securityHeaders,
} from "../../server/coursePage.ts";

const mig = (n) =>
  readFileSync(new URL(`../../migrations/${n}`, import.meta.url), "utf8");
const INDEX = readFileSync(
  new URL("../../apps/web/index.html", import.meta.url),
  "utf8",
).replaceAll("__SITE_URL__", "https://site.test");
// The website's files: index.html, and a share picture for the "rag" course only.
const PICTURES = new Set(["/course-thumbnails/rag-og.png"]);
const assets = {
  fetch: async (input) => {
    const path = new URL(input instanceof Request ? input.url : String(input))
      .pathname;
    if (PICTURES.has(path))
      return new Response(null, { headers: { "Content-Type": "image/png" } });
    if (path === "/index.html")
      return new Response(INDEX, { headers: { "Content-Type": "text/html" } });
    return new Response("<html>not found, the website page</html>", {
      headers: { "Content-Type": "text/html" },
    });
  },
};
const ask = (id, method = "GET") =>
  handleCoursePage(
    new Request(`https://site.test/courses/${id}`, { method }),
    env,
    id,
    assets,
  );
let env;

beforeEach(() => {
  const d1 = createD1();
  for (const f of [
    "0001_schema.sql",
    "0002_payments.sql",
    "0003_country_prices.sql",
    "0005_course_duration.sql",
    "0006_trial_enrollments.sql",
    "0007_lessons_start_at_1.sql",
    "0008_drop_exercise.sql",
    "0009_lesson_gates.sql",
    "0010_question_asked.sql",
    "0011_visual_lessons.sql",
    "0014_visual_state.sql",
    "0012_subscription_plans.sql",
    "0015_team_seats.sql",
    "0016_team_change_limit.sql",
    "0013_fresh_lessons_not_updated.sql",
    "0021_course_categories.sql",
  ])
    d1.sqlite.exec(mig(f));
  // 0004 (sign-in tables) is not loaded here; plans.ts reads this one column of it.
  d1.sqlite.exec(
    "ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;",
  );
  d1.sqlite
    .prepare(
      "INSERT INTO courses (id, title, description, published) VALUES (?,?,?,?)",
    )
    .run("rag", "RAG Systems", "Build a RAG app.\nStep by step.", 1);
  d1.sqlite
    .prepare(
      "UPDATE courses SET highlights = ?, topics = ?, updated_at = ? WHERE id = ?",
    )
    .run(
      JSON.stringify(["Lesson 1: Intro", "Lesson 2: Chunking"]),
      JSON.stringify(["RAG", "Search"]),
      "2026-10-30T10:00:00.000Z",
      "rag",
    );
  d1.sqlite
    .prepare(
      "INSERT INTO courses (id, title, description, published) VALUES (?,?,?,?)",
    )
    .run("draft", "Secret Draft", "hidden", 0);
  d1.sqlite
    .prepare(
      "INSERT INTO courses (id, title, description, published) VALUES (?,?,?,?)",
    )
    .run(
      "evil",
      `"><script>alert(1)</script> & 'x'`,
      `<img src=x onerror=alert(1)>`,
      1,
    );
  env = { DB: d1, TEST_AUTH_URL: "https://s.test" };
});

test("a published course gets its own title, description, link and picture", async () => {
  const html = await (await ask("rag")).text();
  assert.match(html, /<title>RAG Systems · Course of AI<\/title>/);
  assert.match(
    html,
    /property="og:title" content="RAG Systems · Course of AI"/,
  );
  assert.match(
    html,
    /property="og:description" content="Build a RAG app\. Step by step\."/,
  );
  assert.match(
    html,
    /property="og:url" content="https:\/\/site\.test\/courses\/rag"/,
  );
  assert.match(
    html,
    /property="og:image" content="https:\/\/site\.test\/course-thumbnails\/rag-og\.png"/,
  );
  assert.match(
    html,
    /name="twitter:title" content="RAG Systems · Course of AI"/,
  );
  assert.match(
    html,
    /rel="canonical" href="https:\/\/site\.test\/courses\/rag"/,
  );
  assert.ok(
    !html.includes("build with AI, evolve with it</title>"),
    "the generic title is gone",
  );
  assert.ok(
    html.includes('<div id="root">') || html.includes('id="root"'),
    "the website itself is still there",
  );
});

test("the card never carries the price", async () => {
  assert.ok(!(await (await ask("rag")).text()).includes("49900"));
});

test("SECURITY: the page keeps every security header of _headers, even if Cloudflare adds none", async () => {
  const file = readFileSync(
    new URL("../../apps/web/public/_headers", import.meta.url),
    "utf8",
  );
  // Only the site-wide block ("/*") holds security headers. Later blocks (/assets/*, /images/* ...) set Cache-Control only.
  const siteWide = file.split(/^\/\*\s*$/m)[1].split(/^\S/m)[0];
  const wanted = Object.fromEntries(
    siteWide
      .split("\n")
      .filter((l) => /^\s+[A-Za-z-]+: /.test(l))
      .map((l) =>
        l
          .trim()
          .split(/: (.*)/s)
          .slice(0, 2),
      ),
  );
  const mine = securityHeaders();
  assert.deepEqual(
    mine,
    wanted,
    "server/coursePage.ts and apps/web/public/_headers must list the same headers",
  );
  const r = await ask("rag");
  for (const k of Object.keys(wanted))
    assert.ok(r.headers.get(k), `${k} is on the course page`);
  // No third-party sign-in address is allowed: sign-in is our own server.
  assert.match(
    r.headers.get("Content-Security-Policy"),
    /connect-src 'self' https:\/\/api\.razorpay\.com /,
  );
  assert.doesNotMatch(
    r.headers.get("Content-Security-Policy"),
    /supabase|accounts\.google\.com/,
  );
});

test("SECURITY: a course title cannot add a tag or a script to the page", async () => {
  const html = await (await ask("evil")).text();
  assert.ok(!html.includes("<script>alert(1)"), "no injected script");
  assert.ok(!html.includes("<img src=x"), "no injected image");
  assert.match(
    html,
    /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &#39;x&#39;/,
  );
  assert.equal((html.match(/<title>/g) ?? []).length, 1);
});

test("an unpublished, unknown or odd id gets the plain website page with a 404 status, nothing about the course", async () => {
  for (const id of ["draft", "nope", "../admin", "A", "x'--"]) {
    const r = await ask(id);
    assert.equal(r.status, 404, id);
    const html = await r.text();
    assert.equal(html, INDEX, id);
    assert.ok(!html.includes("Secret Draft"));
  }
});

test("other methods and a broken database never break the page", async () => {
  assert.equal(await (await ask("rag", "POST")).text(), INDEX);
  env.DB = null;
  const r = await ask("rag");
  assert.equal(r.status, 200);
  assert.equal(await r.text(), INDEX);
});

test("injectCourseMeta leaves a page without those tags alone", () => {
  const plain = "<html><head></head><body>hi</body></html>";
  assert.equal(
    injectCourseMeta(plain, {
      siteName: "S",
      title: "T",
      description: "D",
      url: "u",
      image: "i",
    }),
    plain,
  );
});

// The course's block is the last one in the page (the site's own block comes first).
const ldBlock = (html) =>
  [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ].at(-1)[1];
const ldOf = (html) => JSON.parse(ldBlock(html));

test("SEO: the page describes the course to search engines (schema.org Course + breadcrumb)", async () => {
  const html = await (await ask("rag")).text();
  const graph = ldOf(html)["@graph"];
  const course = graph.find((n) => n["@type"] === "Course");
  assert.equal(course.name, "RAG Systems");
  assert.equal(course.url, "https://site.test/courses/rag");
  assert.equal(course.image, "https://site.test/course-thumbnails/rag-og.png");
  assert.deepEqual(course.teaches, ["Intro", "Chunking"]);
  assert.equal(course.keywords, "RAG, Search");
  assert.equal(course.dateModified, "2026-10-30T10:00:00.000Z");
  assert.equal(course.provider["@type"], "Organization");
  assert.ok(
    !JSON.stringify(course).includes("49900"),
    "no price: it depends on the visitor's country",
  );
  const crumbs = graph.find(
    (n) => n["@type"] === "BreadcrumbList",
  ).itemListElement;
  assert.deepEqual(
    crumbs.map((c) => c.name),
    ["Courses", "RAG Systems"],
  );
  assert.match(
    html,
    /name="robots" content="index, follow, max-image-preview:large"/,
  );
});

test("SECURITY: course text cannot break out of the structured data", async () => {
  const html = await (await ask("evil")).text();
  const block = ldBlock(html);
  assert.ok(!block.includes("</script>") && !block.includes("<script>"));
  assert.equal(
    ldOf(html)["@graph"][0].name,
    `"><script>alert(1)</script> & 'x'`,
    "still readable as data",
  );
});

test("a course without its own share picture falls back to the site picture", async () => {
  const html = await (await ask("evil")).text();
  assert.match(
    html,
    /property="og:image" content="https:\/\/site\.test\/og-default\.png"/,
  );
});

test("SEO: the canonical address is the one the site was built for, not the address that was asked", async () => {
  const built = INDEX.replaceAll(
    "https://site.test",
    "https://www.mycourses.in",
  );
  const res = await handleCoursePage(
    new Request("https://my-site.pages.dev/courses/rag"),
    env,
    "rag",
    {
      fetch: async (i) =>
        String(i.url ?? i).endsWith("index.html")
          ? new Response(built)
          : new Response(null, { headers: { "Content-Type": "image/png" } }),
    },
  );
  const html = await res.text();
  assert.match(
    html,
    /rel="canonical" href="https:\/\/www\.mycourses\.in\/courses\/rag"/,
  );
  assert.match(
    html,
    /property="og:url" content="https:\/\/www\.mycourses\.in\/courses\/rag"/,
  );
  assert.ok(!html.includes("my-site.pages.dev"));
});

test("sitemap.xml lists the public pages and the published courses only", async () => {
  const r = await handleSitemap(
    new Request("https://site.test/sitemap.xml"),
    env,
    assets,
  );
  const xml = await r.text();
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-type"), /xml/);
  assert.match(xml, /<loc>https:\/\/site\.test\/<\/loc>/);
  assert.match(
    xml,
    /<loc>https:\/\/site\.test\/courses\/rag<\/loc><lastmod>2026-10-30<\/lastmod>/,
  );
  assert.match(xml, /<loc>https:\/\/site\.test\/courses\/evil<\/loc>/);
  assert.ok(!xml.includes("draft"), "an unpublished course is never listed");
  assert.ok(!/admin|dashboard|checkout/.test(xml));
});

test("sitemap.xml says 'try later' (not an empty list) when the database cannot be read", async () => {
  env.DB = null;
  const r = await handleSitemap(
    new Request("https://site.test/sitemap.xml"),
    env,
    assets,
  );
  assert.equal(r.status, 503);
});
