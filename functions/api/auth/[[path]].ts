// /api/auth/*: our own Google sign-in and OAuth server (Better Auth). Sign-in, callback, sign-out, and the OAuth
// addresses AI apps use (authorize, token, register, keys).
import { handleAuthRoute } from "../../../server/betterAuth.ts";
import type { Env } from "../../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env, waitUntil }) =>
  handleAuthRoute(request, env, { waitUntil: (p) => waitUntil(p) });
