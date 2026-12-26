// GET /api/courses: published courses for the landing page. Public: no login, no lesson content.
// Courses have no price of their own: they are covered by subscription plans (see plans.ts and GET /api/plans).
import { db } from "./db.ts";
import { type Env, setEnv } from "./env.ts";
import { API_HEADERS, clientIp, jsonResponse } from "./http.ts";
import { tooMany } from "./ratelimit.ts";
import { isFreeLesson } from "./order.ts";
import { listPublishedPlans } from "./plans.ts";

export async function handleCourses(req: Request, env: Env): Promise<Response> {
  if (req.method !== "GET" && req.method !== "HEAD")
    return new Response("Use GET.", {
      status: 405,
      headers: { ...API_HEADERS, Allow: "GET, HEAD" },
    });
  setEnv(env);
  const fail = (status: number, message: string) =>
    jsonResponse({ error: message }, status);
  // Public and with no login: every call reads the database. Brake an address that hammers it (best effort,
  // per running instance; add a Cloudflare rate limiting rule for a hard limit).
  const ip = clientIp(req);
  if (ip && tooMany(`courses:${ip}`, 120))
    return jsonResponse(
      { error: "Too many requests. Please wait a minute." },
      429,
      { "Retry-After": "60" },
    );
  // The same for every visitor, so a browser may keep it for a minute.
  const cache = { "Cache-Control": "private, max-age=60" };

  // GET /api/courses?categories=1: the categories that have at least one published course, in order (for filter tabs).
  if (new URL(req.url).searchParams.get("categories") !== null) {
    const [{ data: cats, error: e1 }, { data: used, error: e2 }] =
      await Promise.all([
        db.from("categories").select("id, name").order("sort"),
        db.from("courses").select("category").eq("published", true),
      ]);
    if (e1 || e2) return fail(500, "Could not load the categories.");
    const live = new Set(
      (used ?? []).map((c: { category: string }) => c.category),
    );
    return jsonResponse(
      (cats ?? []).filter((c: { id: string }) => live.has(c.id)),
      200,
      cache,
    );
  }

  // GET /api/courses?id=<slug>: one course for its own page (what you learn, the plans that include it). Public, no lesson text.
  const wanted = new URL(req.url).searchParams.get("id");
  if (wanted !== null) {
    if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(wanted))
      return fail(404, "That course was not found.");
    const [{ data: course, error: e1 }, { data: lessons, error: e2 }] =
      await Promise.all([
        db
          .from("courses")
          .select(
            "id, title, description, category, highlights, topics, updated_at",
          )
          .eq("id", wanted)
          .eq("published", true)
          .maybeSingle(),
        db
          .from("lessons")
          .select("number, title")
          .eq("course_id", wanted)
          .order("number"),
      ]);
    if (e1 || e2) return fail(500, "Could not load the course.");
    if (!course) return fail(404, "That course was not found.");
    // The plans on sale that include this course. If they cannot be read, the page still works without them.
    const plans = await listPublishedPlans().catch(() => []);
    return jsonResponse(
      {
        ...course,
        plans: plans
          .filter((p) => p.courses.some((c) => c.id === wanted))
          .map((p) => ({
            id: p.id,
            name: p.name,
            priceCents: p.priceCents,
            currency: p.currency,
            durationMonths: p.durationMonths,
          })),
        lessonCount: (lessons ?? []).length,
        trialLessons: (lessons ?? [])
          .filter((l) => isFreeLesson(l.number))
          .map((l) => l.title),
      },
      200,
      cache,
    );
  }

  const { data, error } = await db
    .from("courses")
    .select(
      "id, title, description, category, highlights, topics, updated_at, last_change",
    )
    .eq("published", true)
    .order("sort");
  if (error) return fail(500, "Could not load the courses.");
  // The list changes only when courses are published, so a browser may keep it for a minute.
  return jsonResponse(data ?? [], 200, cache);
}
