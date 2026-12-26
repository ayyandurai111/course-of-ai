// /courses/<id>: the course page with its own share card (title, description, picture) and search-engine data.
import { handleCoursePage } from "../../server/coursePage.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env & { ASSETS: Fetcher }> = ({
  request,
  env,
  params,
}) => handleCoursePage(request, env, String(params.id ?? ""), env.ASSETS);
