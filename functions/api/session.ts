// GET /api/session: who is signed in. Read straight from D1 (server/session.ts), without Better Auth.
import { handleSession } from "../../server/session.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleSession(request, env);
