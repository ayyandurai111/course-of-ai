// GET /api/plans: the public pricing page's data (plans on sale and the courses each covers).
import { handlePlans } from "../../server/plansApi.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handlePlans(request, env);
