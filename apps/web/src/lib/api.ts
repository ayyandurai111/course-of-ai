import { saveAdminHint } from "./adminHint";
export type CourseStatus = {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  priceCents: number; // 0 = free
  currency: string;
  enrolled: boolean;
  // The learner pressed "Free enroll" on this paid course: it shows in My courses with a "Free trial" ribbon.
  trialJoined: boolean;
  // Access period. 6 or 12 months, set per course by an admin. `expiresAt` / `daysLeft` are null when the
  // learner has no end date. `expiredAt` is set when the learner HAD the course and the time ran out.
  durationMonths: number;
  expiresAt: string | null;
  daysLeft: number | null;
  expiredAt: string | null;
  total: number;
  doneCount: number;
  percent: number;
  // Free trial (a course not bought yet): free lessons done / total free lessons.
  trialTotal: number;
  trialDone: number;
  trialLastLesson: number;
  // Names of the free lessons, so the page can show names instead of numbers.
  trialLessons: string[];
  nextLesson: number | null;
  resume: { lesson: number; step: number; total: number } | null;
  goal: string | null;
  // "updated" while the learner still has a new or changed lesson to finish.
  flag: "updated" | null;
  lessons: {
    number: number;
    title: string;
    done: boolean;
    state: "done" | "current" | "locked";
    flag: "new" | "updated" | null;
  }[];
};

export type Status = {
  isAdmin: boolean;
  hasEnrollment: boolean;
  courses: CourseStatus[];
};

// Every call goes to our own server (a Cloudflare Pages Function at /api/account). The browser sends the
// signed login cookie set after Google sign-in by itself; the server decides who is asking from that.
async function call<T>(action: string, extra: Record<string, unknown> = {}): Promise<T> {
  let response: Response;
  // A request that never comes back must not leave the page on a skeleton: give up after 20 seconds.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    response = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action, ...extra }),
      signal: controller.signal,
    });
  } catch {
    // No response at all: the browser could not reach the server (offline, timed out, or not deployed yet).
    throw new Error("Could not reach the server. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    /* not JSON: keep the default message */
  }
  if (!response.ok) {
    const message = (body as { error?: unknown } | null)?.error;
    if (response.status === 404 && typeof message !== "string")
      throw new Error("The server functions are not deployed. Deploy with: npm run deploy");
    throw new Error(typeof message === "string" ? message : "Something went wrong. Please try again.");
  }
  return body as T;
}

// ---- Admin panel (every call is checked again on the server: only ADMIN_EMAILS with a confirmed email) ----
export type Resume = { lesson: number; step: number; total: number } | null;
export type DayCount = { date: string; count: number };
export type AttentionItem = {
  userId: string;
  email: string;
  course: string;
  courseTitle: string;
  since: string | null;
  days: number;
};
export type AdminCourse = {
  id: string;
  title: string;
  published: boolean;
  enrolled: number;
  completed: number;
  avgPercent: number;
  completionRate: number;
  lessons: { number: number; title: string; done: number; inProgress: number; dropOff: number }[];
};
export type AdminOverview = {
  kpis: {
    learners: number;
    new7: number;
    new30: number;
    active7: number;
    enrollments: number;
    completions: number;
    avgProgress: number;
  };
  signups: DayCount[];
  enrollmentsDaily: DayCount[];
  neverStarted: { total: number; items: AttentionItem[] };
  inactive: { total: number; items: AttentionItem[] };
  courses: AdminCourse[];
  truncated: boolean;
};

export type LearnerFilters = {
  search: string;
  course: string;
  status: "" | "active" | "revoked";
  progress: "" | "not_started" | "in_progress" | "finished";
  sort: "joined" | "active" | "progress";
  dir: "asc" | "desc";
};
export type LearnerListRow = {
  id: string;
  email: string;
  joinedAt: string | null;
  lastActive: string | null;
  percent: number;
  status: "active" | "revoked" | "none";
  courses: { id: string; title: string; status: "active" | "revoked"; percent: number }[];
};
export type LearnerList = {
  total: number;
  page: number;
  pages: number;
  pageSize: number;
  learners: LearnerListRow[];
  truncated: boolean;
};
export type LearnerDetail = {
  id: string;
  email: string;
  joinedAt: string | null;
  lastSignIn: string | null;
  courses: {
    courseId: string;
    courseTitle: string;
    status: "active" | "revoked";
    source: string;
    enrolledAt: string | null;
    expiresAt: string | null;
    expired: boolean;
    doneCount: number;
    total: number;
    percent: number;
    completed: boolean;
    resume: Resume;
    goal: string | null;
    lastActive: string | null;
  }[];
  grantable: { id: string; title: string }[];
};
export type ActivityData = {
  events: {
    type: "signup" | "enrollment" | "completion";
    at: string;
    email: string;
    course: string | null;
    courseTitle: string | null;
    detail: string | null;
  }[];
  audit: {
    id: string;
    at: string;
    admin: string;
    action: "grant" | "revoke" | "restore" | "publish" | "unpublish" | "price";
    learner: string | null;
    course: string | null;
    courseTitle: string | null;
    // For price changes: "IN: 499.00 INR → 599.00 INR".
    note: string | null;
  }[];
};
export type CountryPrice = { country: string; priceCents: number; currency: string };
export type AdminOrders = {
  totals: Record<string, number>;
  // False when migration 0003 has not been applied yet: the country prices cannot be used until it is.
  countryPricesReady: boolean;
  orders: {
    id: string;
    receiptNo: string;
    email: string;
    courseTitle: string;
    amount: number;
    currency: string;
    country: string | null;
    status: "paid" | "refunded";
    paymentId: string | null;
    paidAt: string;
  }[];
  courses: {
    id: string;
    title: string;
    priceCents: number;
    currency: string;
    published: boolean;
    // How long a learner keeps the course after getting it: 6 or 12 months (set next to the prices).
    durationMonths: 6 | 12;
    countryPrices: CountryPrice[];
  }[];
};
export type AccessMode = "grant" | "revoke" | "restore";

export const getStatus = () =>
  call<Status>("status").then((s) => {
    saveAdminHint(s.isAdmin); // remembered so the next /admin visit shows the right loading outline
    return s;
  });
export const getAdminOverview = () => call<AdminOverview>("admin_overview");
export const getAdminLearners = (f: LearnerFilters, page: number) =>
  call<LearnerList>("admin_learners", { ...f, page });
export const getAdminLearner = (user: string) => call<LearnerDetail>("admin_learner", { user });
export const setAccess = (user: string, course: string, mode: AccessMode) =>
  call<{ ok: true }>("admin_set_access", { user, course, mode });
export const setPublished = (course: string, published: boolean) =>
  call<{ ok: true; unchanged?: true }>("admin_set_published", { course, published });
export const setDuration = (course: string, months: 6 | 12) =>
  call<{ ok: true; unchanged?: true }>("admin_set_duration", { course, months });
export const getAdminActivity = () => call<ActivityData>("admin_activity");
export const exportLearners = (f: LearnerFilters) =>
  call<{ filename: string; csv: string; learners: number; rows: number }>("admin_export_learners", { ...f });
export const getAdminOrders = () => call<AdminOrders>("admin_orders");
// `confirm` is sent only after the admin said yes to a big change (see isBigChange in money.ts).
export const setPrice = (course: string, priceCents: number, currency: string, confirm = false) =>
  call<{ ok: true; unchanged?: true }>("admin_set_price", {
    course,
    priceCents,
    currency,
    ...(confirm ? { confirm } : {}),
  });
export const setCountryPrice = (
  course: string,
  country: string,
  priceCents: number,
  currency: string,
  confirm = false,
) =>
  call<{ ok: true; unchanged?: true }>("admin_set_country_price", {
    course,
    country,
    priceCents,
    currency,
    ...(confirm ? { confirm } : {}),
  });
export const removeCountryPrice = (course: string, country: string) =>
  call<{ ok: true }>("admin_remove_country_price", { course, country });

// ---- Paid courses (Razorpay) ----
export type NewOrder = {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  courseTitle: string;
  email: string;
};
export type RazorpayResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};
export type MyOrder = {
  id: string;
  receiptNo: string;
  courseId: string;
  courseTitle: string;
  amount: number;
  currency: string;
  status: "paid" | "refunded";
  paymentId: string | null;
  paidAt: string;
};
// `seen` is the price on the page. The server decides the real price; it only refuses if the two differ.
export const createOrder = (course: string, seen?: { amount: number; currency: string }) =>
  call<NewOrder>("create_order", {
    course,
    ...(seen ? { expectedAmount: seen.amount, expectedCurrency: seen.currency } : {}),
  });
export const verifyPayment = (r: RazorpayResult) =>
  call<{ status: "paid" | "pending"; courseId: string }>("verify_payment", { ...r });
export const getMyOrders = () => call<{ orders: MyOrder[] }>("orders");

export const enroll = (course: string) => call<Status>("enroll", { course });
// "Free enroll" on a PAID course: joins the free trial only (the rest still needs a purchase).
export const enrollTrial = (course: string) => call<Status>("enroll_trial", { course });

// Public course list for the landing page (published courses only, no login needed).
export type PublicCourse = {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  topics: string[];
  price_cents: number; // 0 = free. Already the price for the visitor's country.
  currency: string;
  price_country: string | null; // the country this special price is for, or null for the default price
  updated_at: string | null;
  last_change: "new" | "updated" | null;
};
export type CourseDetail = Omit<PublicCourse, "last_change"> & {
  lessonCount: number;
  trialLessons: string[];
};

// "Lesson 3: Tools" -> "Tools". Learners see lesson names, never numbers.
export const lessonName = (title: string) => title.replace(/^Lesson \d+:\s*/, "");

// ["A", "B"] -> "A and B"
export const joinNames = (names: string[]) =>
  names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

export async function getCourseDetail(id: string): Promise<CourseDetail> {
  const response = await fetch(`/api/courses?id=${encodeURIComponent(id)}`);
  if (response.status === 404) throw new Error("That course was not found.");
  if (!response.ok) throw new Error("Could not load the course.");
  return (await response.json()) as CourseDetail;
}
export async function getPublicCourses(): Promise<PublicCourse[]> {
  const response = await fetch("/api/courses");
  if (!response.ok) throw new Error("Could not load the courses.");
  return (await response.json()) as PublicCourse[];
}
