// Group study: who may get the room, and the follow-the-leader lease. Real server code + real SQLite.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { setEnv } from "../../server/env.ts";
import {
  studyRoom,
  studyState,
  studyLead,
  LEASE_MS,
} from "../../server/study.ts";

const OWNER = "11111111-1111-4111-8111-111111111111";
const MEMBER = "22222222-2222-4222-8222-222222222222";
const OUTSIDER = "33333333-3333-4333-8333-333333333333";
const SOLO = "44444444-4444-4444-8444-444444444444";
let d1;

beforeEach(() => {
  d1 = createD1();
  for (const f of readdirSync(new URL("../../migrations/", import.meta.url))
    .filter((n) => n.endsWith(".sql"))
    .sort())
    d1.sqlite.exec(
      readFileSync(new URL(`../../migrations/${f}`, import.meta.url), "utf8"),
    );
  d1.sqlite.exec(`
    INSERT INTO users (id, email) VALUES
      ('${OWNER}','owner@example.com'),('${MEMBER}','member@example.com'),
      ('${OUTSIDER}','out@example.com'),('${SOLO}','solo@example.com');
    UPDATE users SET name = 'Raj' WHERE email = 'owner@example.com';
    INSERT INTO courses (id, title, published) VALUES ('c-a','A',1);
    INSERT INTO plans (id,name,price_cents,currency,duration_months,published,seats) VALUES
      ('team','Team',49900,'inr',1,1,3),('one','One',49900,'inr',1,1,1);
    INSERT INTO plan_courses (plan_id, course_id) VALUES ('team','c-a'),('one','c-a');
    INSERT INTO subscriptions (user_id,plan_id,expires_at) VALUES
      ('${OWNER}','team','2999-01-01T00:00:00.000Z'),('${SOLO}','one','2999-01-01T00:00:00.000Z');
    INSERT INTO plan_members (owner_id, plan_id, email) VALUES ('${OWNER}','team','member@example.com');`);
  setEnv({ DB: d1, BETTER_AUTH_SECRET: "test-secret" });
});

const mine = { plan: "team" };
const theirs = { plan: "team", by: "owner@example.com" };
const rej = (p, re) => assert.rejects(p, (e) => re.test(e.message));

test("the buyer and a seated member get the SAME room; outsiders and single-seat plans get none", async () => {
  const a = await studyRoom(OWNER, mine);
  const b = await studyRoom(MEMBER, theirs);
  assert.equal(a.room, b.room);
  assert.match(a.room, /^CourseOfAI-[0-9a-f]{32}$/);
  await rej(studyRoom(OUTSIDER, mine), /active team plan/);
  await rej(studyRoom(OUTSIDER, theirs), /active team plan/);
  await rej(studyRoom(SOLO, { plan: "one" }), /team plans/);
});

test("a removed member loses the room on the next call", async () => {
  await studyRoom(MEMBER, theirs);
  d1.sqlite.exec("DELETE FROM plan_members");
  await rej(studyRoom(MEMBER, theirs), /active team plan/);
});

test("lead and follow: the leader's place reaches the member", async () => {
  assert.deepEqual((await studyState(MEMBER, theirs)).session, { live: false });
  await studyLead(OWNER, {
    ...mine,
    name: "Raj",
    course: "c-a",
    lesson: 2,
    step: 3,
  });
  const s = (await studyState(MEMBER, theirs)).session;
  assert.deepEqual(s, {
    live: true,
    mine: false,
    hostName: "Raj",
    course: "c-a",
    lesson: 2,
    step: 3,
  });
  assert.equal((await studyState(OWNER, mine)).session.mine, true);
});

test("only one leader at a time, until the leader goes quiet", async () => {
  await studyLead(OWNER, { ...mine, course: "c-a", lesson: 1, step: 1 });
  await rej(
    studyLead(MEMBER, { ...theirs, course: "c-a", lesson: 5, step: 1 }),
    /Someone else is leading/,
  );
  // The leader moves on: still the leader.
  await studyLead(OWNER, { ...mine, course: "c-a", lesson: 1, step: 4 });
  // Silent for longer than the lease: the member may take over.
  d1.sqlite.exec(
    `UPDATE study_sessions SET updated_at = ${Date.now() - LEASE_MS - 1000}`,
  );
  assert.deepEqual((await studyState(MEMBER, theirs)).session, { live: false });
  const t = await studyLead(MEMBER, {
    ...theirs,
    course: "c-a",
    lesson: 5,
    step: 1,
  });
  assert.equal(t.session.mine, true);
  assert.equal((await studyState(OWNER, mine)).session.mine, false);
});

test("release, and validation", async () => {
  await studyLead(OWNER, { ...mine, course: "c-a", lesson: 1, step: 1 });
  await studyLead(MEMBER, { ...theirs, release: true }); // not the leader: changes nothing
  assert.equal((await studyState(OWNER, mine)).session.live, true);
  await studyLead(OWNER, { ...mine, release: true });
  assert.equal((await studyState(OWNER, mine)).session.live, false);
  for (const bad of [
    { course: "../x", lesson: 1, step: 1 },
    { course: "c-a", lesson: -1, step: 1 },
    { course: "c-a", lesson: 1.5, step: 1 },
    { course: "c-a", lesson: 1, step: 0 },
    { course: "c-a", lesson: 1, step: 999 },
  ])
    await rej(studyLead(OWNER, { ...mine, ...bad }), /Invalid lesson/);
  await rej(studyState(OWNER, { plan: "Not A Slug" }), /Invalid plan/);
});
