// /sitemap.xml: public pages plus every published course, always up to date.
import { handleSitemap } from "../server/coursePage.ts";
import type { Env } from "../server/env.ts";

export const onRequest: PagesFunction<Env & { ASSETS: Fetcher }> = ({
  request,
  env,
}) =>
  request.method === "GET" || request.method === "HEAD"
    ? handleSitemap(request, env, env.ASSETS)
    : new Response("Use GET.", { status: 405 });
