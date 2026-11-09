import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
// Used when VITE_SITE_URL is not set. Change it to your real address (or set VITE_SITE_URL in .env).
const DEFAULT_SITE_URL = "https://course-of-ai.com";

// Social sites and Google need full web addresses in meta tags (https://...), not "/page".
// This puts your real address into index.html and writes robots.txt at build time. /sitemap.xml is made on request by functions/sitemap.xml.ts (it lists the
// published courses).
// Published courses, read from courses/<id>/course.json. They become plain links in index.html, so a crawler that
// does not run JavaScript (or cannot reach /api/courses) can still find every course page.
function publishedCourseLinks(): string {
  const dir = `${ROOT}courses`;
  if (!existsSync(dir)) return "";
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(`${dir}/${d.name}/course.json`))
    .map((d) => ({ id: d.name, ...JSON.parse(readFileSync(`${dir}/${d.name}/course.json`, "utf8")) }))
    .filter((c) => c.published === true && typeof c.title === "string")
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .map((c) => `<li><a href="/courses/${c.id}">${c.title.replace(/[&<>"]/g, "")}</a></li>`)
    .join("");
}

function siteMeta(siteUrl: string): Plugin {
  const url = siteUrl.replace(/\/+$/, "");
  return {
    name: "site-meta",
    transformIndexHtml: (html) =>
      html.replaceAll("__SITE_URL__", url).replaceAll("__SEO_COURSES__", publishedCourseLinks()),
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: [
          "User-agent: *",
          "Allow: /",
          // The home page and course pages load their course data from /api/courses. Google must be able to
          // fetch it to see the page. The longer Allow rule wins over "Disallow: /api/" below.
          "Allow: /api/courses",
          "Disallow: /admin",
          "Disallow: /dashboard",
          "Disallow: /api/",
          "Disallow: /mcp",
          "Disallow: /oauth/",
          "Disallow: /checkout/",
          "Disallow: /payment/",
          "Disallow: /purchases",
          "",
          `Sitemap: ${url}/sitemap.xml`,
          "",
        ].join("\n"),
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ROOT, "VITE_");
  return {
    plugins: [react(), siteMeta(env.VITE_SITE_URL || DEFAULT_SITE_URL)],
    // One .env for the whole repo, at the root. Only VITE_* variables reach the browser.
    envDir: ROOT,
    // `npm run dev` serves only the website. Calls to /api and /mcp go to the Cloudflare dev server
    // (`npm run dev:api`, port 8788), which runs the Pages Functions and a local D1 database.
    server: {
      proxy: {
        "/api": "http://127.0.0.1:8788",
        "/mcp": "http://127.0.0.1:8788",
        "/.well-known": "http://127.0.0.1:8788",
      },
    },
  };
});
