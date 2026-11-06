// GET /api/courses: published courses for the landing page. Public: no login, no lesson content.
import { db } from "./db.ts";
import { type Env, setEnv } from "./env.ts";
import { API_HEADERS, clientIp, jsonResponse } from "./http.ts";
import { tooMany } from "./ratelimit.ts";
import { countryOf } from "./countries.ts";
import { displayOverrides, priceOf } from "./pricing.ts";
import { isFreeLesson } from "./order.ts";

export async function handleCourses(req: Request, env: Env): Promise<Response> {
  if (req.method !== "GET" && req.method !== "HEAD")
    return new Response("Use GET.", { status: 405, headers: { ...API_HEADERS, Allow: "GET, HEAD" } });
  setEnv(env);
  const fail = (status: number, message: string) => jsonResponse({ error: message }, status);
  // Public and with no login: every call reads the database. Brake an address that hammers it (best effort,
  // per running instance; add a Cloudflare rate limiting rule for a hard limit).
  const ip = clientIp(req);
  if (ip && tooMany(`courses:${ip}`, 120))
    return jsonResponse({ error: "Too many requests. Please wait a minute." }, 429, { "Retry-After": "60" });
  // The price depends on the visitor's country, so these answers are kept by the visitor's own browser only.
  // A shared copy (Cloudflare's cache) would show one country's price to everyone.
  const cache = { "Cache-Control": "private, max-age=60" };
  const country = countryOf(req);
  const overrides = await displayOverrides(country);

  // GET /api/courses?id=<slug>: one course for its own page (price, what you learn). Public, no lesson text.
  const wanted = new URL(req.url).searchParams.get("id");
  if (wanted !== null) {
    if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(wanted)) return fail(404, "That course was not found.");
    const [{ data: course, error: e1 }, { data: lessons, error: e2 }] = await Promise.all([
      db
        .from("courses")
        .select("id, title, description, highlights, topics, price_cents, currency, updated_at")
        .eq("id", wanted)
        .eq("published", true)
        .maybeSingle(),
      db.from("lessons").select("number, title").eq("course_id", wanted).order("number"),
    ]);
    if (e1 || e2) return fail(500, "Could not load the course.");
    if (!course) return fail(404, "That course was not found.");
    const price = priceOf(course, country, overrides);
    return jsonResponse(
      {
        ...course,
        price_cents: price.priceCents,
        currency: price.currency,
        price_country: price.country,
        lessonCount: (lessons ?? []).length,
        trialLessons: (lessons ?? []).filter((l) => isFreeLesson(l.number)).map((l) => l.title),
      },
      200,
      cache,
    );
  }

  const { data, error } = await db
    .from("courses")
    .select("id, title, description, highlights, topics, price_cents, currency, updated_at, last_change")
    .eq("published", true)
    .order("sort");
  if (error) return fail(500, "Could not load the courses.");
  const list = (data ?? []).map((c) => {
    const price = priceOf(c, country, overrides);
    return { ...c, price_cents: price.priceCents, currency: price.currency, price_country: price.country };
  });
  // The list changes only when courses are published or priced, so a browser may keep it for a minute.
  return jsonResponse(list, 200, cache);
}
