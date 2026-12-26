// GET /api/plans: the subscription plans on sale, with the courses each one covers. Public: no login.
import { type Env, setEnv } from "./env.ts";
import { API_HEADERS, clientIp, jsonResponse } from "./http.ts";
import { tooMany } from "./ratelimit.ts";
import { listPublishedPlans } from "./plans.ts";

export async function handlePlans(req: Request, env: Env): Promise<Response> {
  if (req.method !== "GET" && req.method !== "HEAD")
    return new Response("Use GET.", {
      status: 405,
      headers: { ...API_HEADERS, Allow: "GET, HEAD" },
    });
  setEnv(env);
  const ip = clientIp(req);
  if (ip && tooMany(`plans:${ip}`, 120))
    return jsonResponse(
      { error: "Too many requests. Please wait a minute." },
      429,
      { "Retry-After": "60" },
    );
  try {
    // The same for every visitor (one price per plan), so a browser may keep it for a minute.
    return jsonResponse(await listPublishedPlans(), 200, {
      "Cache-Control": "private, max-age=60",
    });
  } catch (e) {
    console.error(
      'plans: could not read the plans. If this says "no such table", run: npm run db:migrate',
      e,
    );
    return jsonResponse({ error: "Could not load the plans." }, 500);
  }
}
