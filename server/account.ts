// Account API for the website: POST /api/account. The browser sends the learner's login token;
// this checks the login cookie (see auth.ts), then does one of a few small actions (see the switch below).
import {
  addMember,
  removeMember,
  TeamError,
  MAX_CHANGES,
  windowStart,
} from "./team.ts";
import { db } from "./db.ts";
import { daysLeft, isExpired } from "./dates.ts";
import { AuthThrottled, authenticate } from "./auth.ts";
import { type Env, getEnv, setEnv } from "./env.ts";
import { jsonResponse, readBodyLimited } from "./http.ts";
import { tooMany } from "./ratelimit.ts";
import {
  FREE_TRIAL_LAST_LESSON,
  courseFlag,
  isAdminEmail,
  isFreeLesson,
  lessonFlag,
  lessonStates,
  percentDone,
  resumePoint,
  visualResume,
  visualStates,
  type VisualRow,
} from "./order.ts";
import {
  AdminError,
  adminActivity,
  adminExportLearners,
  adminLearner,
  adminLearners,
  adminOverview,
  adminSetAccess,
  adminSetPublished,
  adminOrders,
  adminPlans,
  adminSavePlan,
  adminSetPlanPublished,
  adminDeletePlan,
} from "./admin.ts";
import { planAccessFor, planIdOf, publishedCourseIds } from "./plans.ts";
import {
  PayError,
  createOrder,
  listMyOrders,
  verifyPayment,
} from "./payments.ts";
import { VisualError, handleVisualAction } from "./visual.ts";
import {
  ProfileError,
  deleteAccount,
  listApps,
  myProfile,
  revokeApp,
} from "./profile.ts";
import { StudyError, studyLead, studyRoom, studyState } from "./study.ts";
import {
  createMeeting,
  deleteMeeting,
  getMeeting,
  listMeetings,
  meetingTeams,
} from "./meetings.ts";

type CourseRow = {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  published: boolean;
  category: string;
};

// A course id is a short slug. Anything else cannot be a real course, so it never reaches the database.
const COURSE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const courseIdOf = (value: unknown) =>
  typeof value === "string" && COURSE_ID.test(value) ? value : "";
const MAX_BODY_BYTES = 4_000;

async function status(userId: string, email: string | undefined) {
  const parts = await Promise.all([
    db
      .from("enrollments")
      .select("course_id, status, created_at, expires_at")
      .eq("user_id", userId),
    db
      .from("courses")
      .select("id, title, description, highlights, published, category")
      .order("sort"),
    db
      .from("lessons")
      .select(
        "course_id, number, title, created_at, content_updated_at, has_visual",
      )
      .order("number"),
    db
      .from("progress")
      .select("course_id, lesson, done_at")
      .eq("user_id", userId),
    db
      .from("lesson_state")
      .select("course_id, lesson, last_step, total_steps")
      .eq("user_id", userId),
    db.from("learner_goals").select("course_id, goal").eq("user_id", userId),
    // Paid courses this learner joined for free (the free trial only; see migration 0006).
    db.from("trial_enrollments").select("course_id").eq("user_id", userId),
    db.from("plans").select("id, name"),
  ]);
  // Where the learner is in the visual lessons (its own progress, apart from the AI teacher's). Only shown on the
  // dashboard, so a failed read (for example before migration 0014) must not take the dashboard down.
  const [{ data: places }, { data: quizzes }] = await Promise.all([
    db
      .from("visual_state")
      .select("course_id, lesson, step, total_steps, updated_at")
      .eq("user_id", userId),
    db
      .from("visual_progress")
      .select("course_id, lesson")
      .eq("user_id", userId),
  ]);
  // A failed read must not look like "this learner owns nothing": that would show a paid course as unbought.
  for (const part of parts) if (part.error) throw new Error(part.error.message);
  const [
    { data: enrollments },
    { data: courses },
    { data: lessons },
    { data: done },
    { data: saved },
    { data: goals },
    { data: trialRows },
    { data: planRows },
  ] = parts;
  const trialJoined = new Set(
    (trialRows ?? []).map((r) => r.course_id as string),
  );

  // The courses this learner has through subscription plans, each with the latest end date that covers it.
  const viaPlans = await planAccessFor(userId);
  const planName = new Map(
    (planRows ?? []).map((p) => [p.id as string, p.name as string]),
  );
  // Testing: an admin (`email` is only passed for a Google-verified one) has every course open and free,
  // published or not. Nothing is written to the enrollments table for it.
  const isAdmin = isAdminEmail(email, getEnv().ADMIN_EMAILS);
  // An enrollment whose end date has passed is OFF: the course behaves as if it were not bought (the learner
  // can buy it again), but we remember when it ended so the dashboard can say so.
  const now = Date.now();
  const live = (e: { status: string; expires_at?: string | null }) =>
    e.status === "active" && !isExpired(e.expires_at, now);
  // Per course: when the access that covers it ends (null = no end date), from a direct enrollment or a plan.
  const endsAt = new Map<string, string | null>();
  const addEnd = (course: string, end: string | null) => {
    if (!endsAt.has(course)) return void endsAt.set(course, end);
    const cur = endsAt.get(course)!;
    // No end date beats any end date; otherwise the later end wins.
    endsAt.set(
      course,
      cur === null || end === null ? null : end > cur ? end : cur,
    );
  };
  for (const e of (enrollments ?? []).filter(live))
    addEnd(e.course_id as string, (e.expires_at ?? null) as string | null);
  for (const [course, v] of viaPlans.courses) addEnd(course, v.expiresAt);
  const viaPlanNames = new Map(
    [...viaPlans.courses].map(([course, v]) => [
      course,
      v.plans.map((id) => planName.get(id) ?? id),
    ]),
  );
  // Access that HAD been given and ran out: the course behaves as not bought (the learner can subscribe again),
  // but we remember when it ended so the dashboard can say so.
  const expiredAt = new Map<string, string>();
  const noteExpired = (course: string, end: string) => {
    const cur = expiredAt.get(course);
    if (!cur || end > cur) expiredAt.set(course, end);
  };
  for (const e of enrollments ?? [])
    if (e.status === "active" && isExpired(e.expires_at, now))
      noteExpired(e.course_id as string, e.expires_at as string);
  const expiredSubs = (viaPlans.subscriptions ?? []).filter(
    (s) => s.status === "active" && isExpired(s.expires_at as string, now),
  );
  if (expiredSubs.length > 0) {
    const { data: links } = await db
      .from("plan_courses")
      .select("plan_id, course_id")
      .in(
        "plan_id",
        expiredSubs.map((s) => s.plan_id),
      );
    const ended = new Map(
      expiredSubs.map((s) => [s.plan_id as string, s.expires_at as string]),
    );
    const published = await publishedCourseIds(
      (links ?? []).map((l) => l.course_id as string),
    );
    for (const l of links ?? [])
      if (published.has(l.course_id as string))
        noteExpired(l.course_id as string, ended.get(l.plan_id as string)!);
  }
  const active = new Set(
    isAdmin
      ? ((courses ?? []) as CourseRow[]).map((c) => c.id)
      : [...endsAt.keys()],
  );
  const finished = new Set(
    (done ?? []).map((r) => `${r.course_id}:${r.lesson}`),
  );
  const doneAt = new Map(
    (done ?? []).map((r) => [
      `${r.course_id}:${r.lesson}`,
      r.done_at as string,
    ]),
  );
  const enrolledAt = new Map<string, string>(
    (enrollments ?? []).map((e) => [
      e.course_id as string,
      e.created_at as string,
    ]),
  );
  // A course that comes from a plan has no enrollment row: it counts from the day the plan started.
  for (const [course, v] of viaPlans.courses) {
    const cur = enrolledAt.get(course);
    if (!cur || v.since < cur) enrolledAt.set(course, v.since);
  }

  // Show published courses, plus any course the learner is enrolled in.
  const visible = ((courses ?? []) as CourseRow[]).filter(
    (c) => c.published || active.has(c.id),
  );

  // Seats and members of the learner's own team plans.
  const teamParts = await Promise.all([
    db.from("plans").select("id, seats"),
    db
      .from("plan_members")
      .select("plan_id, email")
      .eq("owner_id", userId)
      .order("created_at"),
    db
      .from("plan_member_removals")
      .select("plan_id, removed_at")
      .eq("owner_id", userId),
  ]);
  for (const r of teamParts) if (r.error) throw new Error(r.error.message);
  // Category names for the dashboard's tabs. Without them the list still works, only without tabs.
  const { data: categories } = await db
    .from("categories")
    .select("id, name")
    .order("sort");

  const seatsOf = new Map(
    (teamParts[0].data ?? []).map((p) => [p.id as string, p.seats as number]),
  );

  // The learner's own plans, for the dashboard: what they are subscribed to and when it ends.
  const subscriptions = isAdmin
    ? []
    : (viaPlans.subscriptions ?? [])
        .filter((sub) => sub.status === "active")
        .map((sub) => ({
          planId: sub.plan_id as string,
          planName:
            planName.get(sub.plan_id as string) ?? (sub.plan_id as string),
          expiresAt: sub.expires_at as string,
          daysLeft: daysLeft(sub.expires_at as string, now),
          expired: isExpired(sub.expires_at as string, now),
          sharedBy: (sub.shared_by ?? null) as string | null,
          seats: sub.shared_by ? 1 : (seatsOf.get(sub.plan_id) ?? 1),
          changesLeft: Math.max(
            0,
            MAX_CHANGES -
              (teamParts[2].data ?? []).filter(
                (r) =>
                  r.plan_id === sub.plan_id && r.removed_at > windowStart(now),
              ).length,
          ),
          members: sub.shared_by
            ? []
            : (teamParts[1].data ?? [])
                .filter((m) => m.plan_id === sub.plan_id)
                .map((m) => m.email as string),
        }));

  return {
    hasEnrollment: active.size > 0,
    isAdmin,
    subscriptions,
    categories: (categories ?? []) as { id: string; name: string }[],
    courses: visible.map((c) => {
      const own = (lessons ?? []).filter((l) => l.course_id === c.id);
      const enrolled = active.has(c.id);
      const states = lessonStates(
        own.map((l) => l.number),
        new Set(
          own
            .filter((l) => finished.has(`${c.id}:${l.number}`))
            .map((l) => l.number),
        ),
      );
      const myPlaces = (
        (places ?? []) as (VisualRow & { course_id: string })[]
      ).filter((r) => r.course_id === c.id);
      const quizDone = new Set(
        (quizzes ?? [])
          .filter((r) => r.course_id === c.id)
          .map((r) => r.lesson as number),
      );
      const withVisual = own
        .filter((l) => l.has_visual === true)
        .map((l) => l.number);
      // The visual lessons' own order: the AI teacher's progress plays no part.
      const visualState = visualStates(
        withVisual,
        quizDone,
        new Set(myPlaces.map((r) => r.lesson)),
      );
      const openVisuals = withVisual.filter(
        (n) => (enrolled || isFreeLesson(n)) && visualState.get(n) !== "locked",
      );
      const place = visualResume(myPlaces, openVisuals, quizDone);
      // The AI teacher's place. The free trial has one too.
      const resume =
        enrolled || c.published
          ? resumePoint(
              (saved ?? []).filter((r) => r.course_id === c.id),
              states,
            )
          : null;
      const flags = new Map(
        own.map((l) => [
          l.number,
          enrolled
            ? lessonFlag(
                l,
                enrolledAt.get(c.id),
                doneAt.get(`${c.id}:${l.number}`),
              )
            : null,
        ]),
      );
      const doneCount = [...states.values()].filter((v) => v === "done").length;
      return {
        id: c.id,
        title: c.title,
        description: c.description,
        highlights: c.highlights,
        category: c.category,
        enrolled,
        // The learner pressed "Free enroll": the course lives in My courses with a "Free trial" ribbon.
        // Never true once the course is really theirs (plan, grant, or an admin).
        trialJoined: !enrolled && trialJoined.has(c.id),
        // The plans that give this course to the learner (empty for a grant or an older purchase).
        planNames: enrolled && !isAdmin ? (viaPlanNames.get(c.id) ?? []) : [],
        // Access period. Only filled for a course the learner has (an admin has no end date).
        // `expiredAt`: the learner had this course and the time ran out (they can subscribe again).
        expiresAt: enrolled && !isAdmin ? (endsAt.get(c.id) ?? null) : null,
        daysLeft:
          enrolled && !isAdmin ? daysLeft(endsAt.get(c.id) ?? null, now) : null,
        expiredAt: !enrolled ? (expiredAt.get(c.id) ?? null) : null,
        total: own.length,
        doneCount: enrolled ? doneCount : 0,
        percent: enrolled ? percentDone(doneCount, own.length) : 0,
        resume,
        visualResume: place
          ? {
              ...place,
              title: own.find((l) => l.number === place.lesson)?.title ?? "",
            }
          : null,
        flag: courseFlag([...flags.values()]),
        goal: enrolled
          ? ((goals ?? []).find((g) => g.course_id === c.id)?.goal ?? null)
          : null,
        // Free trial progress, for a course the learner has no access to: how many of the free lessons are done.
        trialTotal: enrolled
          ? 0
          : own.filter((l) => isFreeLesson(l.number)).length,
        trialDone: enrolled
          ? 0
          : own.filter(
              (l) =>
                isFreeLesson(l.number) && finished.has(`${c.id}:${l.number}`),
            ).length,
        trialLastLesson: FREE_TRIAL_LAST_LESSON,
        // Names of the free lessons (shown instead of lesson numbers).
        // How many lessons have a visual on the website (0 hides the link on the dashboard).
        visualCount: withVisual.length,
        visualDone: withVisual.filter((n) => quizDone.has(n)).length,
        trialLessons: enrolled
          ? []
          : own.filter((l) => isFreeLesson(l.number)).map((l) => l.title),
        nextLesson: enrolled
          ? ([...states].find(([, st]) => st === "current")?.[0] ?? null)
          : null,
        // Lesson list and progress are only sent for courses the learner is enrolled in.
        lessons: enrolled
          ? own.map((l) => ({
              number: l.number,
              title: l.title,
              done: states.get(l.number) === "done",
              state: states.get(l.number)!,
              flag: flags.get(l.number) ?? null,
            }))
          : [],
      };
    }),
  };
}

export async function handleAccount(req: Request, env: Env): Promise<Response> {
  setEnv(env);
  const json = (body: unknown, status = 200) => jsonResponse(body, status);

  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  try {
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_BODY_BYTES)
      return json({ error: "Request too large." }, 413);

    const user = await authenticate(req, { door: "site" });
    if (!user) return json({ error: "Please log in again." }, 401);
    const userId = user.id;
    // Admin rights follow the email address, so the address must be one the person has proved they own.
    // Otherwise someone could sign up with an admin's address and be treated as that admin.
    const verifiedEmail = user.emailConfirmed ? user.email : undefined;
    // Defence in depth for admin rights: besides a confirmed address, the person must have signed in with Google
    // (the only sign-in this site offers). If email sign-up is ever switched on by mistake in the sign-in settings, an
    // attacker who registers an admin's address still does not become that admin.
    const adminEmail = user.providers.includes("google")
      ? verifiedEmail
      : undefined;

    if (tooMany(`account:${userId}`, 60))
      return json({ error: "Too many requests. Please wait a minute." }, 429);

    // Counted while it is read, so a chunked upload with no Content-Length cannot get past the limit.
    const raw = await readBodyLimited(req, MAX_BODY_BYTES);
    if (raw === null) return json({ error: "Request too large." }, 413);
    let body: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
        body = parsed;
    } catch {
      /* an empty or broken body is treated as no action */
    }

    if (body.action === "status") {
      return json(await status(userId, adminEmail));
    }

    // ---- Admin actions. Same check for all: ADMIN_EMAILS + a confirmed email, decided here on the server. ----
    if (typeof body.action === "string" && body.action.startsWith("admin_")) {
      if (!isAdminEmail(adminEmail, getEnv().ADMIN_EMAILS))
        return json({ error: "Not allowed." }, 403);
      // Stricter limit than the general one. Exports are heavy, so they get a smaller allowance.
      if (
        tooMany(`admin:${userId}`, 50) ||
        (body.action === "admin_export_learners" &&
          tooMany(`export:${userId}`, 5))
      )
        return json({ error: "Too many requests. Please wait a minute." }, 429);
      const admin = { id: userId, email: (adminEmail as string).toLowerCase() };
      try {
        switch (body.action) {
          case "admin_overview":
            return json(await adminOverview());
          case "admin_learners":
            return json(await adminLearners(body));
          case "admin_learner":
            return json(await adminLearner(body));
          case "admin_set_access":
            return json(await adminSetAccess(body, admin));
          case "admin_set_published":
            return json(await adminSetPublished(body, admin));
          case "admin_orders":
            return json(await adminOrders());
          case "admin_plans":
            return json(await adminPlans());
          case "admin_save_plan":
            return json(await adminSavePlan(body, admin));
          case "admin_set_plan_published":
            return json(await adminSetPlanPublished(body, admin));
          case "admin_delete_plan":
            return json(await adminDeletePlan(body, admin));
          case "admin_activity":
            return json(await adminActivity());
          case "admin_export_learners":
            return json(await adminExportLearners(body));
          default:
            return json({ error: "Unknown action." }, 400);
        }
      } catch (e) {
        // A plain, safe message for mistakes the admin can fix. Anything else is logged and hidden.
        if (e instanceof AdminError)
          return json({ error: e.message }, e.status);
        throw e;
      }
    }

    // ---- Visual lessons (the website side of a lesson; access is decided in access.ts, same as the MCP). ----
    if (typeof body.action === "string" && body.action.startsWith("visual_")) {
      try {
        return json(await handleVisualAction(user, body));
      } catch (e) {
        if (e instanceof VisualError)
          return json({ error: e.message, ...e.extra }, e.status);
        throw e;
      }
    }

    // ---- Team seats: only the buyer's own subscription can be changed (see team.ts). ----
    if (body.action === "team_add" || body.action === "team_remove") {
      if (!verifiedEmail)
        return json({ error: "Please confirm your email address first." }, 403);
      if (tooMany(`team:${userId}`, 10))
        return json({ error: "Too many requests. Please wait a minute." }, 429);
      const owner = { id: userId, email: verifiedEmail };
      try {
        return json(
          body.action === "team_add"
            ? await addMember(owner, body)
            : await removeMember(owner, body),
        );
      } catch (e) {
        if (e instanceof TeamError) return json({ error: e.message }, e.status);
        throw e;
      }
    }

    // ---- Group study: the private live-meeting room of a team plan (see study.ts). ----
    if (
      body.action === "study_room" ||
      body.action === "study_state" ||
      body.action === "study_lead"
    ) {
      // The page asks every few seconds while a meeting is open, so this has its own, larger allowance.
      if (tooMany(`study:${userId}`, 40))
        return json({ error: "Too many requests. Please wait a minute." }, 429);
      try {
        return json(
          body.action === "study_room"
            ? await studyRoom(userId, body)
            : body.action === "study_state"
              ? await studyState(userId, body)
              : await studyLead(userId, body),
        );
      } catch (e) {
        if (e instanceof StudyError)
          return json({ error: e.message }, e.status);
        throw e;
      }
    }

    // ---- Group study meetings: the dashboard's Group study tab (see meetings.ts). ----
    if (
      body.action === "meeting_teams" ||
      body.action === "meeting_list" ||
      body.action === "meeting_get" ||
      body.action === "meeting_create" ||
      body.action === "meeting_delete"
    ) {
      if (tooMany(`meeting:${userId}`, 60))
        return json({ error: "Too many requests. Please wait a minute." }, 429);
      try {
        return json(
          body.action === "meeting_teams"
            ? await meetingTeams(userId)
            : body.action === "meeting_list"
              ? await listMeetings(userId)
              : body.action === "meeting_get"
                ? await getMeeting(userId, body)
                : body.action === "meeting_create"
                  ? await createMeeting(userId, body)
                  : await deleteMeeting(userId, body),
        );
      } catch (e) {
        if (e instanceof StudyError)
          return json({ error: e.message }, e.status);
        throw e;
      }
    }

    // ---- Subscription plans (Razorpay). Everything is checked again on the server; see payments.ts. ----
    if (
      body.action === "create_order" ||
      body.action === "verify_payment" ||
      body.action === "orders"
    ) {
      try {
        if (body.action === "orders") return json(await listMyOrders(userId));
        if (!verifiedEmail)
          return json(
            { error: "Please confirm your email address first." },
            403,
          );
        if (tooMany(`pay:${userId}`, 15))
          return json(
            { error: "Too many requests. Please wait a minute." },
            429,
          );
        if (body.action === "create_order") {
          if (isAdminEmail(adminEmail, getEnv().ADMIN_EMAILS))
            return json(
              { error: "Admins already have every course. No payment needed." },
              409,
            );
          const planId = planIdOf(body.plan);
          if (!planId)
            return json({ error: "That plan is not available." }, 404);
          // The price the learner saw. The server still decides the real price; this only stops a surprise.
          const seen = body.expectedAmount;
          const expected =
            typeof seen === "number" &&
            Number.isInteger(seen) &&
            typeof body.expectedCurrency === "string"
              ? { amount: seen, currency: body.expectedCurrency }
              : undefined;
          return json(
            await createOrder({ id: userId, email: verifiedEmail }, planId, {
              expected,
            }),
          );
        }
        return json(await verifyPayment(userId, body));
      } catch (e) {
        if (e instanceof PayError) return json({ error: e.message }, e.status);
        throw e;
      }
    }

    // ---- The Account page: facts about my account, and the AI apps I allowed (see profile.ts). ----
    if (
      body.action === "profile_get" ||
      body.action === "apps_list" ||
      body.action === "apps_revoke"
    ) {
      if (tooMany(`apps:${userId}`, 30))
        return json({ error: "Too many requests. Please wait a minute." }, 429);
      try {
        return json(
          body.action === "profile_get"
            ? await myProfile(userId)
            : body.action === "apps_list"
              ? await listApps(userId)
              : await revokeApp(userId, body),
        );
      } catch (e) {
        if (e instanceof ProfileError)
          return json({ error: e.message }, e.status);
        throw e;
      }
    }

    // ---- Delete my account (see deleteAccount in profile.ts). Strict limit: it is one-way. ----
    if (body.action === "account_delete") {
      if (tooMany(`delete:${userId}`, 5))
        return json({ error: "Too many requests. Please wait a minute." }, 429);
      try {
        return json(
          await deleteAccount({ id: userId, email: user.email }, body),
        );
      } catch (e) {
        if (e instanceof ProfileError)
          return json({ error: e.message }, e.status);
        throw e;
      }
    }

    if (body.action === "enroll_trial") {
      const courseId = courseIdOf(body.course);
      // An admin already has every course, so there is nothing to join.
      if (courseId && isAdminEmail(adminEmail, getEnv().ADMIN_EMAILS))
        return json(await status(userId, adminEmail));
      const { data: course } = await db
        .from("courses")
        .select("id")
        .eq("id", courseId)
        .eq("published", true)
        .maybeSingle();
      if (!course) return json({ error: "That course is not available." }, 404);
      const { data: existing } = await db
        .from("enrollments")
        .select("status, expires_at")
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .maybeSingle();
      if (existing?.status === "revoked")
        return json(
          {
            error:
              "Your access to this course was turned off. Please contact support.",
          },
          403,
        );
      // This door only ever saves "joined the free trial". It never writes to `enrollments` or `subscriptions`, so it
      // can never open a lesson that the free trial does not already open.
      const { data: again } = await db
        .from("trial_enrollments")
        .select("course_id")
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .maybeSingle();
      if (!again) {
        const { error: e } = await db
          .from("trial_enrollments")
          .insert({ user_id: userId, course_id: courseId });
        if (e) {
          // Two requests can arrive together: if the other one saved the row, that is fine.
          const { data: raced } = await db
            .from("trial_enrollments")
            .select("course_id")
            .eq("user_id", userId)
            .eq("course_id", courseId)
            .maybeSingle();
          if (!raced) throw e;
        }
      }
      return json(await status(userId, adminEmail));
    }

    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    if (e instanceof AuthThrottled)
      return json({ error: "Too many requests. Please wait a minute." }, 429);
    console.error(e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
