// The shop and info pages. The site has no router library: App.tsx asks this file what the address means.
export type ShopRoute =
  | { page: "checkout"; id: string }
  | {
      page: "success" | "failed" | "purchases" | "contact" | "faq" | "pricing";
    };

const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function shopRouteFor(path: string): ShopRoute | null {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/payment/success") return { page: "success" };
  if (p === "/payment/failed") return { page: "failed" };
  if (p === "/purchases") return { page: "purchases" };
  if (p === "/contact") return { page: "contact" };
  if (p === "/faq") return { page: "faq" };
  if (p === "/pricing") return { page: "pricing" };
  const m = p.match(/^\/checkout\/([^/]+)$/);
  if (m && SLUG.test(m[1])) return { page: "checkout", id: m[1] };
  return null;
}

// /courses/<id> was the page that sold one course. Shared links still use it, so it forwards to the course's lessons.
// /study?plan=<plan>[&by=<buyer email>]: the group-study room of a team plan.
// /study?meeting=<id>: a meeting made in the dashboard's Group study tab (the link people share). The server reads
// plan = "meeting:<id>" as that meeting's own room, so the call code only ever passes the plan string along.
const MEETING_ID = /^[a-f0-9]{20}$/;
export function studyFromSearch(
  search: string,
): { plan: string; by: string | null; meeting?: string } | null {
  const q = new URLSearchParams(search);
  const meeting = q.get("meeting") ?? "";
  if (MEETING_ID.test(meeting))
    return { plan: `meeting:${meeting}`, by: null, meeting };
  const plan = q.get("plan") ?? "";
  if (!SLUG.test(plan)) return null;
  const by = q.get("by");
  return { plan, by: by && by.length <= 254 ? by : null };
}

export const meetingLink = (id: string) => `/study?meeting=${id}`;

export const studyLink = (plan: string, by: string | null) =>
  `/study?plan=${encodeURIComponent(plan)}${by ? `&by=${encodeURIComponent(by)}` : ""}`;

export function courseLinkTarget(path: string): string | null {
  const m = path.replace(/\/+$/, "").match(/^\/courses\/([^/]+)$/);
  return m && SLUG.test(m[1]) ? `/learn/${m[1]}` : null;
}

// The plan id the payment pages were opened for (/payment/success?plan=...). Anything odd is ignored.
// (/checkout/<id> is the checkout of a PLAN: the id is a plan id.)
export function planFromSearch(search: string): string {
  const id = new URLSearchParams(search).get("plan") ?? "";
  return SLUG.test(id) ? id : "";
}
