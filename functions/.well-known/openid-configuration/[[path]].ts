// /.well-known/openid-configuration/api/auth: tells an AI app where our OAuth server's addresses are (RFC 8414).
import { handleWellKnown } from "../../../server/betterAuth.ts";
import type { Env } from "../../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  request.method === "GET" || request.method === "HEAD"
    ? handleWellKnown(request, env, "openid-configuration")
    : new Response("Use GET.", { status: 405 });
