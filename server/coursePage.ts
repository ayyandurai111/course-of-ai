// GET /courses/<id>: the website's page, with the course's own title, description and picture in the <head>.
//
// Why: WhatsApp, Telegram, X, LinkedIn and Facebook read the raw HTML when someone shares a link. They do not run
// the website's JavaScript, so without this every shared course would show the generic site card.
// The page itself is unchanged: the same index.html is sent, so the website opens as usual.
//
// It also adds search-engine data for the course (schema.org "Course" + breadcrumb) and uses the site address
// the website was built for (VITE_SITE_URL) for the canonical link, so a pages.dev copy never competes with it.
//
// Only published courses get their own card, and only the public fields (title, description). The text goes into
// the HTML escaped, so a course title can never add a tag or a script. The answer holds no price (the price
// depends on the visitor's country), so one shared copy is fine.
import { db } from "./db.ts";
import { type Env, setEnv } from "./env.ts";

const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

// The address the website was built for: index.html carries it in its canonical link (VITE_SITE_URL).
export function siteUrlOf(html: string, fallback: string): string {
  const m =
    html.match(/<link\s[^>]*?rel="canonical"[^>]*?href="([^"]+)"/i) ??
    html.match(/<link\s[^>]*?href="([^"]+)"[^>]*?rel="canonical"/i);
  try {
    const u = new URL(m?.[1] ?? "");
    return u.protocol === "https:" || u.protocol === "http:"
      ? u.origin
      : fallback;
  } catch {
    return fallback;
  }
}

// JSON for a <script type="application/ld+json"> block. "<" and line separators are escaped, so no text from the
// database can close the script tag.
export const safeJsonLd = (data: unknown) =>
  JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

export type CardMeta = {
  siteName: string;
  title: string;
  description: string;
  url: string;
  image: string;
  /** Search-engine data: the page is described to Google as a Course. Omitted when not given. */
  jsonLd?: unknown;
  /** Plain HTML for crawlers that do not run JavaScript. Replaces <main id="seo-fallback"> in index.html. */
  body?: { lessons: string[]; topics: string[] };
};

// Swaps the content of the meta tags that share cards use. A tag that is missing is left alone.
export function injectCourseMeta(html: string, m: CardMeta): string {
  const title = `${m.title} · ${m.siteName}`;
  const description = m.description.replace(/\s+/g, " ").trim().slice(0, 300);
  const set = (attr: "property" | "name", key: string, value: string) => {
    const tag = new RegExp(`<meta\\s[^>]*?${attr}="${key}"[^>]*?>`, "i");
    html = html.replace(
      tag,
      () => `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`,
    );
  };
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    () => `<title>${escapeHtml(title)}</title>`,
  );
  html = html.replace(
    /<link\s[^>]*?rel="canonical"[^>]*?>/i,
    () => `<link rel="canonical" href="${escapeHtml(m.url)}" />`,
  );
  set("name", "description", description);
  set("property", "og:type", "website");
  set("property", "og:url", m.url);
  set("property", "og:title", title);
  set("property", "og:description", description);
  set("property", "og:image", m.image);
  set("property", "og:image:secure_url", m.image);
  set("property", "og:image:alt", m.title);
  set("name", "twitter:title", title);
  set("name", "twitter:description", description);
  set("name", "twitter:image", m.image);
  set("name", "twitter:image:alt", m.title);
  set("name", "robots", "index, follow, max-image-preview:large");
  if (m.body)
    html = html.replace(/<main id="seo-fallback">[\s\S]*?<\/main>/i, () => {
      const li = (items: string[]) =>
        items.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
      return (
        `<main id="seo-fallback"><p><a href="/">All courses</a></p><h1>${escapeHtml(m.title)}</h1>` +
        `<p>${escapeHtml(description)}</p>` +
        (m.body!.topics.length ? `<ul>${li(m.body!.topics)}</ul>` : "") +
        (m.body!.lessons.length
          ? `<h2>What you will learn</h2><ol>${li(m.body!.lessons)}</ol>`
          : "") +
        `</main>`
      );
    });
  if (m.jsonLd !== undefined)
    html = html.replace(
      /<\/head>/i,
      () =>
        `<script type="application/ld+json">${safeJsonLd(m.jsonLd)}</script>\n  </head>`,
    );
  return html;
}

// The same security headers as apps/web/public/_headers. Cloudflare applies that file to the website's files, but
// not reliably to Function answers, so this page carries its own copy. A test keeps the two lists identical.
export function securityHeaders(): Record<string, string> {
  return {
    "Content-Security-Policy": `default-src 'self'; script-src 'self' https://checkout.razorpay.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.googleusercontent.com https://*.razorpay.com; font-src 'self' data:; connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com; frame-src https://api.razorpay.com https://checkout.razorpay.com; object-src 'none'; base-uri 'self'; form-action 'self' https://api.razorpay.com https://checkout.razorpay.com; frame-ancestors 'none'; upgrade-insecure-requests`,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": `camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com")`,
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    "X-Permitted-Cross-Domain-Policies": "none",
  };
}

type Assets = { fetch(input: Request | string | URL): Promise<Response> };

// Pictures for share cards live in public/course-thumbnails/<course-id>-og.png. A course without one falls back to
// the site picture, so a shared link never shows a broken image.
async function shareImage(
  assets: Assets,
  origin: string,
  site: string,
  id: string,
): Promise<string> {
  const path = `/course-thumbnails/${id}-og.png`;
  try {
    const r = await assets.fetch(
      new Request(new URL(path, origin), { method: "HEAD" }),
    );
    if (r.ok && (r.headers.get("content-type") ?? "").startsWith("image/"))
      return `${site}${path}`;
  } catch {
    /* use the site picture */
  }
  return `${site}/og-default.png`;
}

// The website page with a real 404 status, so Google drops a course address that does not exist (a soft 404 would
// keep it as a thin duplicate of the home page). The website itself still opens and says "not found".
function notFoundPage(page: Response, method: string): Response {
  const headers = new Headers(page.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Robots-Tag", "noindex");
  return new Response(method === "HEAD" ? null : page.body, {
    status: 404,
    headers,
  });
}

export async function handleCoursePage(
  req: Request,
  env: Env,
  id: string,
  assets: Assets,
): Promise<Response> {
  const origin = new URL(req.url).origin;
  // The plain website page: used as is for every request this function cannot improve.
  const page = await assets.fetch(new URL("/index.html", origin));
  if (req.method !== "GET" && req.method !== "HEAD") return page;
  if (!SLUG.test(id)) return notFoundPage(page, req.method);
  try {
    setEnv(env);
    const { data: course, error } = await db
      .from("courses")
      .select("id, title, description, highlights, topics, updated_at")
      .eq("id", id)
      .eq("published", true)
      .maybeSingle();
    if (error) return page; // the database had a problem: not a "missing course", so no 404
    if (!course) return notFoundPage(page, req.method);
    const raw = await page.text();
    const site = siteUrlOf(raw, origin);
    const url = `${site}/courses/${id}`;
    const image = await shareImage(assets, origin, site, id);
    const title = String(course.title);
    const description = String(course.description ?? "");
    const lessons = (Array.isArray(course.highlights) ? course.highlights : [])
      .map((h: unknown) => String(h).replace(/^Lesson \d+:\s*/, ""))
      .slice(0, 40);
    const topics = (Array.isArray(course.topics) ? course.topics : [])
      .map(String)
      .slice(0, 6);
    const html = injectCourseMeta(raw, {
      siteName: "Course of AI",
      title,
      description,
      url,
      image,
      body: { lessons, topics },
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Course",
            "@id": `${url}#course`,
            name: title,
            description: description.replace(/\s+/g, " ").trim(),
            url,
            image,
            inLanguage: "en",
            courseMode: "online",
            ...(topics.length ? { keywords: topics.join(", ") } : {}),
            ...(lessons.length ? { teaches: lessons } : {}),
            ...(course.updated_at
              ? { dateModified: String(course.updated_at) }
              : {}),
            provider: {
              "@type": "Organization",
              "@id": `${site}/#organization`,
              name: "Course of AI",
              url: `${site}/`,
            },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Courses",
                item: `${site}/`,
              },
              { "@type": "ListItem", position: 2, name: title, item: url },
            ],
          },
        ],
      },
    });
    return new Response(req.method === "HEAD" ? null : html, {
      status: 200,
      headers: {
        ...securityHeaders(),
        ...Object.fromEntries(page.headers),
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (e) {
    console.error("course page: could not add the share card", e);
    return page; // never break the page because of the card
  }
}

// GET /sitemap.xml: the public pages and every PUBLISHED course (with the date it last changed), so search engines
// find new courses without a rebuild. Drafts never appear.
const STATIC_PAGES = [
  "/",
  "/pricing",
  "/faq",
  "/contact",
  "/privacy",
  "/terms",
  "/refund",
];
export async function handleSitemap(
  req: Request,
  env: Env,
  assets: Assets,
): Promise<Response> {
  const origin = new URL(req.url).origin;
  let site = origin;
  try {
    site = siteUrlOf(
      await (await assets.fetch(new URL("/index.html", origin))).text(),
      origin,
    );
    setEnv(env);
  } catch {
    /* the request's own address is the fallback */
  }
  const { data, error } = await db
    .from("courses")
    .select("id, updated_at")
    .eq("published", true)
    .order("sort");
  if (error)
    return new Response("Try again later.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  const day = (t: unknown) => {
    const d = new Date(String(t ?? ""));
    return Number.isNaN(d.getTime())
      ? ""
      : `<lastmod>${d.toISOString().slice(0, 10)}</lastmod>`;
  };
  const rows = [
    ...STATIC_PAGES.map(
      (p) => `  <url><loc>${escapeHtml(site + p)}</loc></url>`,
    ),
    ...(data ?? [])
      .filter((c: { id: string }) => SLUG.test(c.id))
      .map(
        (c: { id: string; updated_at: unknown }) =>
          `  <url><loc>${escapeHtml(`${site}/courses/${c.id}`)}</loc>${day(c.updated_at)}</url>`,
      ),
  ];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`,
    {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
