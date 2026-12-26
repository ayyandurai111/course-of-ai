// POST /api/account: everything the website asks of the server (status, enroll, admin actions).
import { handleAccount } from "../../server/account.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleAccount(request, env);
