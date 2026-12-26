// GET /api/courses: the public course list for the landing page (published courses, no lesson content).
import { handleCourses } from "../../server/courses.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleCourses(request, env);
