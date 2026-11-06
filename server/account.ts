// Account API for the website: POST /api/account. The browser sends the learner's login token;
// this checks the login cookie (see auth.ts), then does one of a few small actions (see the switch below).
import { db } from "./db.ts";
import { daysLeft, expiryFor, isExpired } from "./dates.ts";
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
  adminSetDuration,
  adminOrders,
  adminSetPrice,
  adminSetCountryPrice,
  adminRemoveCountryPrice,
} from "./admin.ts";
import { countryOf } from "./countries.ts";
import { PriceLookupError, countryOverrides, displayOverrides, priceOf } from "./pricing.ts";
import { PayError, createOrder, listMyOrders, verifyPayment } from "./payments.ts";

type CourseRow = {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  published: boolean;
  price_cents: number;
  currency: string;
  duration_months: number;
};

// A course id is a short slug. Anything else cannot be a real course, so it never reaches the database.
const COURSE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const courseIdOf = (value: unknown) => (typeof value === "string" && COURSE_ID.test(value) ? value : "");
const MAX_BODY_BYTES = 4_000;

async function status(userId: string, email: string | undefined, country: string) {
  const parts = await Promise.all([
    db.from("enrollments").select("course_id, status, created_at, expires_at").eq("user_id", userId),
    db
      .from("courses")
      .select("id, title, description, highlights, published, price_cents, currency, duration_months")
      .order("sort"),
    db.from("lessons").select("course_id, number, title, created_at, content_updated_at").order("number"),
    db.from("progress").select("course_id, lesson, done_at").eq("user_id", userId),
    db.from("lesson_state").select("course_id, lesson, last_step, total_steps").eq("user_id", userId),
    db.from("learner_goals").select("course_id, goal").eq("user_id", userId),
    // Paid courses this learner joined for free (the free trial only; see migration 0006).
    db.from("trial_enrollments").select("course_id").eq("user_id", userId),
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
  ] = parts;
  const trialJoined = new Set((trialRows ?? []).map((r) => r.course_id as string));

  // The price each course has for THIS visitor's country (the default price if it has no special one).
  const overrides = await displayOverrides(country);
  // Testing: an admin (`email` is only passed for a Google-verified one) has every course open and free,
  // published or not. Nothing is written to the enrollments table for it.
  const isAdmin = isAdminEmail(email, getEnv().ADMIN_EMAILS);
  // An enrollment whose end date has passed is OFF: the course behaves as if it were not bought (the learner
  // can buy it again), but we remember when it ended so the dashboard can say so.
  const now = Date.now();
  const live = (e: { status: string; expires_at?: string | null }) =>
    e.status === "active" && !isExpired(e.expires_at, now);
  const expiredAt = new Map(
    (enrollments ?? [])
      .filter((e) => e.status === "active" && isExpired(e.expires_at, now))
      .map((e) => [e.course_id as string, e.expires_at as string]),
  );
  const endsAt = new Map(
    (enrollments ?? []).filter(live).map((e) => [e.course_id as string, (e.expires_at ?? null) as string | null]),
  );
  const active = new Set(
    isAdmin
      ? ((courses ?? []) as CourseRow[]).map((c) => c.id)
      : (enrollments ?? []).filter(live).map((e) => e.course_id),
  );
  const finished = new Set((done ?? []).map((r) => `${r.course_id}:${r.lesson}`));
  const doneAt = new Map((done ?? []).map((r) => [`${r.course_id}:${r.lesson}`, r.done_at as string]));
  const enrolledAt = new Map((enrollments ?? []).map((e) => [e.course_id, e.created_at as string]));

  // Show published courses, plus any course the learner is enrolled in.
  const visible = ((courses ?? []) as CourseRow[]).filter((c) => c.published || active.has(c.id));

  return {
    hasEnrollment: active.size > 0,
    isAdmin,
    courses: visible.map((c) => {
      const own = (lessons ?? []).filter((l) => l.course_id === c.id);
      const enrolled = active.has(c.id);
      const states = lessonStates(
        own.map((l) => l.number),
        new Set(own.filter((l) => finished.has(`${c.id}:${l.number}`)).map((l) => l.number)),
      );
      const resume = enrolled
        ? resumePoint(
            (saved ?? []).filter((r) => r.course_id === c.id),
            states,
          )
        : null;
      const flags = new Map(
        own.map((l) => [
          l.number,
          enrolled ? lessonFlag(l, enrolledAt.get(c.id), doneAt.get(`${c.id}:${l.number}`)) : null,
        ]),
      );
      const doneCount = [...states.values()].filter((v) => v === "done").length;
      const price = priceOf(c, country, overrides);
      return {
        id: c.id,
        title: c.title,
        description: c.description,
        highlights: c.highlights,
        priceCents: price.priceCents,
        currency: price.currency,
        enrolled,
        // The learner pressed "Free enroll": the course lives in My courses with a "Free trial" ribbon.
        // Never true once the course is really theirs (bought, granted, or an admin).
        trialJoined: !enrolled && trialJoined.has(c.id),
        // Access period. Only filled for a course the learner has (an admin has no end date).
        // `expiredAt`: the learner had this course and the time ran out (they can renew it).
        durationMonths: c.duration_months,
        expiresAt: enrolled && !isAdmin ? (endsAt.get(c.id) ?? null) : null,
        daysLeft: enrolled && !isAdmin ? daysLeft(endsAt.get(c.id) ?? null, now) : null,
        expiredAt: !enrolled ? (expiredAt.get(c.id) ?? null) : null,
        total: own.length,
        doneCount: enrolled ? doneCount : 0,
        percent: enrolled ? percentDone(doneCount, own.length) : 0,
        resume,
        flag: courseFlag([...flags.values()]),
        goal: enrolled ? ((goals ?? []).find((g) => g.course_id === c.id)?.goal ?? null) : null,
        // Free trial progress, for a course the learner has not bought: how many of the free lessons are done.
        trialTotal: enrolled ? 0 : own.filter((l) => isFreeLesson(l.number)).length,
        trialDone: enrolled
          ? 0
          : own.filter((l) => isFreeLesson(l.number) && finished.has(`${c.id}:${l.number}`)).length,
        trialLastLesson: FREE_TRIAL_LAST_LESSON,
        // Names of the free lessons (shown instead of lesson numbers).
        trialLessons: enrolled ? [] : own.filter((l) => isFreeLesson(l.number)).map((l) => l.title),
        nextLesson: enrolled ? ([...states].find(([, st]) => st === "current")?.[0] ?? null) : null,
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
    if (declared > MAX_BODY_BYTES) return json({ error: "Request too large." }, 413);

    const user = await authenticate(req, { door: "site" });
    if (!user) return json({ error: "Please log in again." }, 401);
    const userId = user.id;
    // Decided here from what Cloudflare saw. Nothing in the request body can change it.
    const country = countryOf(req);
    // Admin rights follow the email address, so the address must be one the person has proved they own.
    // Otherwise someone could sign up with an admin's address and be treated as that admin.
    const verifiedEmail = user.emailConfirmed ? user.email : undefined;
    // Defence in depth for admin rights: besides a confirmed address, the person must have signed in with Google
    // (the only sign-in this site offers). If email sign-up is ever switched on by mistake in the sign-in settings, an
    // attacker who registers an admin's address still does not become that admin.
    const adminEmail = user.providers.includes("google") ? verifiedEmail : undefined;

    if (tooMany(`account:${userId}`, 60))
      return json({ error: "Too many requests. Please wait a minute." }, 429);

    // Counted while it is read, so a chunked upload with no Content-Length cannot get past the limit.
    const raw = await readBodyLimited(req, MAX_BODY_BYTES);
    if (raw === null) return json({ error: "Request too large." }, 413);
    let body: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed;
    } catch {
      /* an empty or broken body is treated as no action */
    }

    if (body.action === "status") {
      return json(await status(userId, adminEmail, country));
    }

    // ---- Admin actions. Same check for all: ADMIN_EMAILS + a confirmed email, decided here on the server. ----
    if (typeof body.action === "string" && body.action.startsWith("admin_")) {
      if (!isAdminEmail(adminEmail, getEnv().ADMIN_EMAILS)) return json({ error: "Not allowed." }, 403);
      // Stricter limit than the general one. Exports are heavy, so they get a smaller allowance.
      if (
        tooMany(`admin:${userId}`, 50) ||
        (body.action === "admin_export_learners" && tooMany(`export:${userId}`, 5))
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
          case "admin_set_duration":
            return json(await adminSetDuration(body, admin));
          case "admin_orders":
            return json(await adminOrders());
          case "admin_set_price":
            return json(await adminSetPrice(body, admin));
          case "admin_set_country_price":
            return json(await adminSetCountryPrice(body, admin));
          case "admin_remove_country_price":
            return json(await adminRemoveCountryPrice(body, admin));
          case "admin_activity":
            return json(await adminActivity());
          case "admin_export_learners":
            return json(await adminExportLearners(body));
          default:
            return json({ error: "Unknown action." }, 400);
        }
      } catch (e) {
        // A plain, safe message for mistakes the admin can fix. Anything else is logged and hidden.
        if (e instanceof AdminError) return json({ error: e.message }, e.status);
        throw e;
      }
    }

    // ---- Paid courses (Razorpay). Everything is checked again on the server; see payments.ts. ----
    if (body.action === "create_order" || body.action === "verify_payment" || body.action === "orders") {
      try {
        if (body.action === "orders") return json(await listMyOrders(userId));
        if (!verifiedEmail) return json({ error: "Please confirm your email address first." }, 403);
        if (tooMany(`pay:${userId}`, 15))
          return json({ error: "Too many requests. Please wait a minute." }, 429);
        if (body.action === "create_order") {
          if (isAdminEmail(adminEmail, getEnv().ADMIN_EMAILS))
            return json({ error: "Admins already have every course. No payment needed." }, 409);
          const courseId = courseIdOf(body.course);
          if (!courseId) return json({ error: "That course is not available." }, 404);
          // The price the learner saw. The server still decides the real price; this only stops a surprise.
          const seen = body.expectedAmount;
          const expected =
            typeof seen === "number" && Number.isInteger(seen) && typeof body.expectedCurrency === "string"
              ? { amount: seen, currency: body.expectedCurrency }
              : undefined;
          return json(
            await createOrder({ id: userId, email: verifiedEmail }, courseId, { country, expected }),
          );
        }
        return json(await verifyPayment(userId, body));
      } catch (e) {
        if (e instanceof PayError) return json({ error: e.message }, e.status);
        throw e;
      }
    }

    if (body.action === "enroll") {
      const courseId = courseIdOf(body.course);
      // An admin already has every course (see status), so there is nothing to enroll in or pay for.
      if (courseId && isAdminEmail(adminEmail, getEnv().ADMIN_EMAILS))
        return json(await status(userId, adminEmail, country));
      const { data: course } = await db
        .from("courses")
        .select("id, price_cents, currency, duration_months")
        .eq("id", courseId)
        .eq("published", true)
        .maybeSingle();
      if (!course) return json({ error: "That course is not available." }, 404);
      // A paid course never opens through this free door. It opens only after a verified payment. "Paid" means
      // paid for THIS visitor's country: a course that is free by default but has a price for one country is
      // not free there. If the country prices cannot be read, stop: do not open a course on a guess.
      let price;
      try {
        price = priceOf(course, country, await countryOverrides(country));
      } catch (e) {
        if (e instanceof PriceLookupError) return json({ error: "Please try again in a little while." }, 503);
        throw e;
      }
      if (price.priceCents > 0) return json({ error: "This course is paid. Please buy it first." }, 402);
      const { data: existing } = await db
        .from("enrollments")
        .select("status, expires_at")
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .maybeSingle();
      if (existing?.status === "revoked")
        return json({ error: "Your access to this course was turned off. Please contact support." }, 403);
      // A free course whose time ran out can be taken again: that starts a new period.
      if (existing?.status === "active" && isExpired(existing.expires_at)) {
        const { error: e } = await db
          .from("enrollments")
          .update({ expires_at: expiryFor(course.duration_months) })
          .eq("user_id", userId)
          .eq("course_id", courseId)
          .eq("status", "active")
          .eq("expires_at", existing.expires_at);
        if (e) throw e;
      }
      // Only ever INSERT a new row. An upsert would UPDATE an existing one, and an update could flip a row an
      // admin revoked a moment ago back to "active" (race), or change a paid enrollment's source to "free".
      if (!existing) {
        const { error: e } = await db
          .from("enrollments")
          .insert({
            user_id: userId,
            course_id: courseId,
            status: "active",
            source: "free",
            expires_at: expiryFor(course.duration_months),
          });
        if (e) {
          // Two requests can arrive together: if the other one created the row, that is fine, unless it is revoked.
          const { data: again } = await db
            .from("enrollments")
            .select("status")
            .eq("user_id", userId)
            .eq("course_id", courseId)
            .maybeSingle();
          if (again?.status === "revoked")
            return json({ error: "Your access to this course was turned off. Please contact support." }, 403);
          if (!again) throw e;
        }
      }
      return json(await status(userId, adminEmail, country));
    }

    if (body.action === "enroll_trial") {
      const courseId = courseIdOf(body.course);
      // An admin already has every course, so there is nothing to join.
      if (courseId && isAdminEmail(adminEmail, getEnv().ADMIN_EMAILS))
        return json(await status(userId, adminEmail, country));
      const { data: course } = await db
        .from("courses")
        .select("id, price_cents, currency")
        .eq("id", courseId)
        .eq("published", true)
        .maybeSingle();
      if (!course) return json({ error: "That course is not available." }, 404);
      let price;
      try {
        price = priceOf(course, country, await countryOverrides(country));
      } catch (e) {
        if (e instanceof PriceLookupError) return json({ error: "Please try again in a little while." }, 503);
        throw e;
      }
      // A free course has its own free door ("enroll"): that gives the whole course.
      if (price.priceCents <= 0) return json({ error: "This course is free. Use Enroll free." }, 400);
      const { data: existing } = await db
        .from("enrollments")
        .select("status, expires_at")
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .maybeSingle();
      if (existing?.status === "revoked")
        return json({ error: "Your access to this course was turned off. Please contact support." }, 403);
      // This door only ever saves "joined the free trial". It never writes to `enrollments`, so it can
      // never open a lesson that the free trial does not already open.
      const { data: again } = await db
        .from("trial_enrollments")
        .select("course_id")
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .maybeSingle();
      if (!again) {
        const { error: e } = await db.from("trial_enrollments").insert({ user_id: userId, course_id: courseId });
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
      return json(await status(userId, adminEmail, country));
    }

    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    if (e instanceof AuthThrottled) return json({ error: "Too many requests. Please wait a minute." }, 429);
    console.error(e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
