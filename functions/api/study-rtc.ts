// POST /api/study-rtc: setup messages for the group-study video call (see server/rtc.ts).
import { handleRtc } from "../../server/rtc.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleRtc(request, env);
