// The shop and info pages. The site has no router library: App.tsx asks this file what the address means.
export type ShopRoute =
  | { page: "course" | "checkout"; id: string }
  | { page: "success" | "failed" | "purchases" | "contact" | "faq" };

const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function shopRouteFor(path: string): ShopRoute | null {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/payment/success") return { page: "success" };
  if (p === "/payment/failed") return { page: "failed" };
  if (p === "/purchases") return { page: "purchases" };
  if (p === "/contact") return { page: "contact" };
  if (p === "/faq") return { page: "faq" };
  const m = p.match(/^\/(courses|checkout)\/([^/]+)$/);
  if (m && SLUG.test(m[2]))
    return { page: m[1] === "courses" ? "course" : "checkout", id: m[2] };
  return null;
}

// The course id the payment pages were opened for (/payment/success?course=...). Anything odd is ignored.
export function courseFromSearch(search: string): string {
  const id = new URLSearchParams(search).get("course") ?? "";
  return SLUG.test(id) ? id : "";
}
