import { saveAdminHint } from "./adminHint";
import type {
  LessonRow as VisualLessonRow,
  Visual,
} from "../features/visual/types";
export type CourseStatus = {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  // The category id, for example "developer" (see courses/categories.json).
  category: string;
  enrolled: boolean;
  // The learner pressed "Free enroll" on this course: it shows in My courses with a "Free trial" ribbon.
  trialJoined: boolean;
  // The subscription plans that give this course to the learner (empty for an admin grant or an older purchase).
  planNames: string[];
  // Access period. `expiresAt` / `daysLeft` are null when the learner has no end date.
  // `expiredAt` is set when the learner HAD the course and the time ran out.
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
  // Lessons that have a visual lesson on the website (0 = no link on the dashboard).
  visualCount: number;
  // Visual lessons with the quiz finished (separate from the AI teacher's doneCount).
  visualDone: number;
  // Names of the free lessons, so the page can show names instead of numbers.
  trialLessons: string[];
  nextLesson: number | null;
  // Where the AI teacher (MCP) stopped, and, separately, where the learner stopped in the visual lessons.
  resume: { lesson: number; step: number; total: number } | null;
  visualResume: {
    lesson: number;
    step: number;
    total: number; // 0 = not opened yet
    title: string;
  } | null;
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

// A plan the learner subscribed to.
export type MySubscription = {
  sharedBy: string | null; // the buyer's email, when this plan is shared with me
  seats: number;
  members: string[];
  changesLeft: number; // removals still allowed in this 30-day window
  planId: string;
  planName: string;
  expiresAt: string;
  daysLeft: number | null;
  expired: boolean;
};

export type Status = {
  isAdmin: boolean;
  hasEnrollment: boolean;
  subscriptions: MySubscription[];
  // All categories in order; the dashboard shows a tab for each one that has a course.
  categories: CourseCategory[];
  courses: CourseStatus[];
};

export type ApiError = Error & { status?: number; reason?: string };

// Every call goes to our own server (a Cloudflare Pages Function at /api/account). The browser sends the
// signed login cookie set after Google sign-in by itself; the server decides who is asking from that.
async function call<T>(
  action: string,
  extra: Record<string, unknown> = {},
  keepalive = false, // let the request finish even when the page is being closed
): Promise<T> {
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
      keepalive,
    });
  } catch {
    // No response at all: the browser could not reach the server (offline, timed out, or not deployed yet).
    throw new Error(
      "Could not reach the server. Check your connection and try again.",
    );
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
      throw new Error(
        "The server functions are not deployed. Deploy with: npm run deploy",
      );
    // `status` and `reason` let a page tell "this lesson is for paying learners" from "finish the earlier lesson first".
    const failure = new Error(
      typeof message === "string"
        ? message
        : "Something went wrong. Please try again.",
    ) as ApiError;
    failure.status = response.status;
    const reason = (body as { reason?: unknown } | null)?.reason;
    if (typeof reason === "string") failure.reason = reason;
    throw failure;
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
  lessons: {
    number: number;
    title: string;
    done: number;
    inProgress: number;
    dropOff: number;
  }[];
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
  courses: {
    id: string;
    title: string;
    status: "active" | "revoked";
    percent: number;
  }[];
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
    // free, razorpay, manual (a direct enrollment) or plan (a subscription plan covers it)
    source: string;
    planName: string | null;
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
    type: "signup" | "enrollment" | "subscription" | "completion";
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
    action:
      | "grant"
      | "revoke"
      | "restore"
      | "publish"
      | "unpublish"
      | "plan"
      | "price"
      | "duration";
    learner: string | null;
    course: string | null;
    courseTitle: string | null;
    // A plain sentence for plan changes: 'Plan "Pro": changed (price 499.00 INR → 599.00 INR)'.
    note: string | null;
  }[];
};
export type AdminOrders = {
  totals: Record<string, number>;
  orders: {
    id: string;
    receiptNo: string;
    email: string;
    // What was bought: "Pro plan" (or, for older orders, a single course).
    item: string;
    amount: number;
    currency: string;
    status: "paid" | "refunded";
    paymentId: string | null;
    paidAt: string;
  }[];
};
export type AdminPlan = {
  id: string;
  name: string;
  features: string[];
  priceCents: number;
  currency: string;
  durationMonths: number;
  seats: number;
  published: boolean;
  courseIds: string[];
  // Learners whose subscription is active right now.
  subscribers: number;
  everSubscribed: number;
};
export type AdminPlans = {
  currencies: string[];
  courses: { id: string; title: string; published: boolean }[];
  plans: AdminPlan[];
};
// What an admin fills in to make or change a plan.
export type PlanDraft = {
  id?: string;
  name: string;
  features: string[];
  courseIds: string[];
  priceCents: number;
  currency: string;
  durationMonths: number;
  seats: number;
  published?: boolean;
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
export const getAdminLearner = (user: string) =>
  call<LearnerDetail>("admin_learner", { user });
export const setAccess = (user: string, course: string, mode: AccessMode) =>
  call<{ ok: true }>("admin_set_access", { user, course, mode });
export const setPublished = (course: string, published: boolean) =>
  call<{ ok: true; unchanged?: true }>("admin_set_published", {
    course,
    published,
  });
export const getAdminActivity = () => call<ActivityData>("admin_activity");
export const exportLearners = (f: LearnerFilters) =>
  call<{ filename: string; csv: string; learners: number; rows: number }>(
    "admin_export_learners",
    { ...f },
  );
export const getAdminOrders = () => call<AdminOrders>("admin_orders");
export const getAdminPlans = () => call<AdminPlans>("admin_plans");
// `confirm` is sent only after the admin said yes to a big price change (see isBigChange in money.ts).
export const savePlan = (plan: PlanDraft, confirm = false) =>
  call<{ ok: true; id: string; unchanged?: true }>("admin_save_plan", {
    ...plan,
    ...(confirm ? { confirm } : {}),
  });
export const setPlanPublished = (plan: string, published: boolean) =>
  call<{ ok: true; unchanged?: true }>("admin_set_plan_published", {
    plan,
    published,
  });
export const deletePlan = (plan: string) =>
  call<{ ok: true }>("admin_delete_plan", { plan });

export const addTeamMember = (plan: string, email: string) =>
  call<{ ok: true }>("team_add", { plan, email });
export const removeTeamMember = (plan: string, email: string) =>
  call<{ ok: true }>("team_remove", { plan, email });

// The private live-meeting room of a team plan (free Jitsi Meet; the server decides who may get the name).
export const getStudyRoom = (plan: string, by: string | null) =>
  call<{ room: string; planName: string; me: Person }>("study_room", {
    plan,
    ...(by ? { by } : {}),
  });

// Follow the leader: what the leader of the study session is looking at (course, lesson, step), or nobody.
export type StudySession =
  | { live: false }
  | {
      live: true;
      mine: boolean;
      hostName: string;
      course: string;
      lesson: number;
      step: number;
    };
export const getStudyState = (plan: string, by: string | null) =>
  call<{ session: StudySession }>("study_state", {
    plan,
    ...(by ? { by } : {}),
  });
export const leadStudy = (
  plan: string,
  by: string | null,
  place: { name?: string; course: string; lesson: number; step: number },
) =>
  call<{ session: StudySession }>("study_lead", {
    plan,
    ...(by ? { by } : {}),
    ...place,
  });
export const stopLeadingStudy = (plan: string, by: string | null) =>
  call<{ session: StudySession }>("study_lead", {
    plan,
    ...(by ? { by } : {}),
    release: true,
  });

// ---- Group study meetings (the dashboard's Group study tab) ----
export type Person = { id: string; name: string; image: string };
// A team plan the learner can make a meeting on, with the teammates they can pick.
export type MeetingTeam = {
  plan: string;
  by: string | null;
  planName: string;
  people: Person[];
};
export type Meeting = {
  id: string;
  title: string;
  course: { id: string; title: string };
  startsAt: number; // milliseconds since 1970
  endsAt: number;
  creator: Person;
  mine: boolean;
  canDelete: boolean; // the maker, or the buyer of the team plan
  members: Person[];
};
export const getMeetingTeams = () =>
  call<{ teams: MeetingTeam[] }>("meeting_teams");
// `now` is the server's clock: the countdown uses it, so a wrong clock on the phone cannot start a meeting early.
export const listMeetings = () =>
  call<{ now: number; meetings: Meeting[] }>("meeting_list");
export const getMeeting = (id: string) =>
  call<{ now: number; meeting: Meeting; me: Person }>("meeting_get", {
    id,
  });
export const createMeeting = (m: {
  plan: string;
  by: string | null;
  title: string;
  course: string;
  startsAt: number | null;
  members: string[];
}) =>
  call<{ now: number; meeting: Meeting }>("meeting_create", {
    ...m,
    by: m.by ?? undefined,
  });
export const deleteMeeting = (id: string) =>
  call<{ ok: true }>("meeting_delete", { id });

// ---- The Account page ----
export type Profile = {
  createdAt: string | null;
  lastSignInAt: string | null;
  providers: string[];
};
// An AI app (Claude Code, Cursor...) the learner clicked "Allow" for.
export type ConnectedApp = {
  clientId: string;
  name: string;
  scopes: string[];
  connectedAt: string | null;
};
export const getProfile = () => call<Profile>("profile_get");
export const listConnectedApps = () =>
  call<{ apps: ConnectedApp[] }>("apps_list");
export const revokeConnectedApp = (clientId: string) =>
  call<{ ok: true }>("apps_revoke", { clientId });
// Delete my account for good. `confirm` is the email address, typed by the learner; the server checks it again.
export const deleteMyAccount = (confirm: string) =>
  call<{ ok: true }>("account_delete", { confirm });

// ---- Subscription plans (Razorpay) ----
export type NewOrder = {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  planName: string;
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
  // What was bought: "Pro plan" (or, for older orders, a single course).
  title: string;
  amount: number;
  currency: string;
  status: "paid" | "refunded";
  paymentId: string | null;
  paidAt: string;
};
// `seen` is the price on the page. The server decides the real price; it only refuses if the two differ.
export const createOrder = (
  plan: string,
  seen?: { amount: number; currency: string },
) =>
  call<NewOrder>("create_order", {
    plan,
    ...(seen
      ? { expectedAmount: seen.amount, expectedCurrency: seen.currency }
      : {}),
  });
export const verifyPayment = (r: RazorpayResult) =>
  call<{ status: "paid" | "pending"; planId: string }>("verify_payment", {
    ...r,
  });
export const getMyOrders = () => call<{ orders: MyOrder[] }>("orders");

// Public course list for the landing page (published courses only, no login needed). Courses have no price:
// they are covered by subscription plans.
export type PublicCourse = {
  id: string;
  title: string;
  description: string;
  // The category id, for example "developer" (see courses/categories.json).
  category: string;
  highlights: string[];
  topics: string[];
  updated_at: string | null;
  last_change: "new" | "updated" | null;
};
export type CourseCategory = { id: string; name: string };
// A plan on sale: what the pricing page shows.
export type PublicPlan = {
  id: string;
  name: string;
  features: string[];
  priceCents: number;
  currency: string;
  durationMonths: number;
  seats: number;
  courses: { id: string; title: string }[];
};
export async function getPublicCourses(): Promise<PublicCourse[]> {
  const response = await fetch("/api/courses");
  if (!response.ok) throw new Error("Could not load the courses.");
  return (await response.json()) as PublicCourse[];
}

// Categories that have at least one published course (filter tabs).
export async function getCourseCategories(): Promise<CourseCategory[]> {
  const response = await fetch("/api/courses?categories=1");
  if (!response.ok) throw new Error("Could not load the categories.");
  return (await response.json()) as CourseCategory[];
}

// ---- Visual lessons (the animated companion of a lesson; the server checks access, see server/visual.ts) ----
export type VisualOpen = {
  course: string;
  lesson: number;
  title: string;
  // The course category (for example "professional"); Professional lessons are drawn as a storyboard.
  category: string;
  state: "done" | "current" | "locked";
  visual: Visual;
  result: { score: number; total: number } | null;
  // Where the learner stopped in this lesson (null = first time).
  position: { step: number; reached: number } | null;
};
export const getVisualList = (course: string) =>
  call<{
    course: string;
    last: { lesson: number; step: number; total: number } | null;
    lessons: VisualLessonRow[];
  }>("visual_list", {
    course,
  });
export const openVisual = (course: string, lesson: number) =>
  call<VisualOpen>("visual_open", { course, lesson });
export const saveVisualPosition = (
  course: string,
  lesson: number,
  step: number,
  reached: number,
) =>
  call<{ step: number; reached: number }>(
    "visual_position",
    { course, lesson, step, reached },
    true,
  );
export const saveVisualResult = (
  course: string,
  lesson: number,
  score: number,
) =>
  call<{ score: number; total: number }>("visual_result", {
    course,
    lesson,
    score,
  });

export async function getPublicPlans(): Promise<PublicPlan[]> {
  const response = await fetch("/api/plans");
  if (!response.ok) throw new Error("Could not load the plans.");
  return (await response.json()) as PublicPlan[];
}
