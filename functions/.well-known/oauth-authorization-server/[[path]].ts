// /.well-known/oauth-authorization-server/api/auth: tells an AI app where our OAuth server's addresses are (RFC 8414).
import { handleWellKnown } from "../../../server/betterAuth.ts";
import type { Env } from "../../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  request.method === "GET" || request.method === "HEAD"
    ? handleWellKnown(request, env, "oauth-authorization-server")
    : new Response("Use GET.", { status: 405 });
