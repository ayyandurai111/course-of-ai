import { SITE_NAME } from "../config/site";

// Per-page meta tags. The site is one HTML file, so each page updates the tags in <head> when it opens.
// (index.html holds the defaults that search and social crawlers see first.)
export type PageMeta = {
  title: string; // without the site name, it is added for you
  description?: string;
  path?: string; // e.g. "/faq"; used for the canonical and og:url
  image?: string; // path or full URL
  noindex?: boolean; // true for private pages (dashboard, checkout...)
};

const DEFAULT_DESCRIPTION =
  "Course of AI: an AI teacher walks you through every course, one small step at a time. You think first, then try it yourself. Visual lessons and group study are included. The first two lessons of each course are free to try.";
const DEFAULT_IMAGE = "/og-default.png";

// Share image for one course: public/course-thumbnails/<course-id>-og.png (1200x630).
export function courseOgImage(courseId: string): string {
  return `/course-thumbnails/${encodeURIComponent(courseId)}-og.png`;
}

// Every icon the site uses. index.html already has these; setPageMeta re-adds any that are missing.
const ICONS: { rel: string; href: string; type?: string; sizes?: string }[] = [
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
  { rel: "icon", href: "/icon-512.png", type: "image/png", sizes: "512x512" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
  { rel: "manifest", href: "/site.webmanifest" },
];

function ensureIcons() {
  for (const i of ICONS) {
    if (document.head.querySelector(`link[rel="${i.rel}"][href="${i.href}"]`))
      continue;
    const el = document.createElement("link");
    el.setAttribute("rel", i.rel);
    el.setAttribute("href", i.href);
    if (i.type) el.setAttribute("type", i.type);
    if (i.sizes) el.setAttribute("sizes", i.sizes);
    document.head.appendChild(el);
  }
}

function setTag(
  selector: string,
  create: () => HTMLElement,
  attr: string,
  value: string,
) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

function meta(key: "name" | "property", name: string, content: string) {
  setTag(
    `meta[${key}="${name}"]`,
    () => {
      const el = document.createElement("meta");
      el.setAttribute(key, name);
      return el;
    },
    "content",
    content,
  );
}

// The site address the page was built for (index.html carries it in its canonical link, set from VITE_SITE_URL).
// Read once, before any page changes the tag. Without this, a visit through www or pages.dev would make that
// address the canonical one.
const SITE_ORIGIN = (() => {
  // No page at all (unit tests in Node): nothing to read.
  if (typeof document === "undefined") return "";
  try {
    const href = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    )?.href;
    return href ? new URL(href).origin : window.location.origin;
  } catch {
    return window.location.origin;
  }
})();

export function absoluteUrl(pathOrUrl: string): string {
  try {
    return new URL(pathOrUrl, SITE_ORIGIN).toString();
  } catch {
    return SITE_ORIGIN;
  }
}

export function setPageMeta(m: PageMeta): void {
  const title = `${m.title} · ${SITE_NAME}`;
  const description = (m.description ?? DEFAULT_DESCRIPTION)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
  const url = absoluteUrl(m.path ?? window.location.pathname);
  const image = absoluteUrl(m.image ?? DEFAULT_IMAGE);

  document.title = title;
  ensureIcons();
  meta("name", "description", description);
  meta(
    "name",
    "robots",
    m.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large",
  );
  setTag(
    'link[rel="canonical"]',
    () => {
      const el = document.createElement("link");
      el.setAttribute("rel", "canonical");
      return el;
    },
    "href",
    url,
  );
  meta("property", "og:title", title);
  meta("property", "og:description", description);
  meta("property", "og:url", url);
  meta("property", "og:image", image);
  meta("property", "og:image:secure_url", image);
  meta("property", "og:image:type", "image/png");
  meta("property", "og:image:width", "1200");
  meta("property", "og:image:height", "630");
  meta("property", "og:image:alt", m.title);
  meta("name", "twitter:title", title);
  meta("name", "twitter:description", description);
  meta("name", "twitter:image", image);
  meta("name", "twitter:image:alt", m.title);
}

// Pages nobody should find in a search engine.
const PRIVATE = [
  "/admin",
  "/dashboard",
  "/checkout",
  "/payment",
  "/purchases",
  "/oauth",
  "/login",
  "/learn",
  "/study",
];
export function isPrivatePath(path: string): boolean {
  return PRIVATE.some((p) => path === p || path.startsWith(p + "/"));
}
