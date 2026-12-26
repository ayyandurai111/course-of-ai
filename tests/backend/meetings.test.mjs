// Group study meetings: who can make one, who sees it, who may open it, and when. Real server code + real SQLite.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { setEnv } from "../../server/env.ts";
import {
  EARLY_MS,
  DURATION_MS,
  createMeeting,
  deleteMeeting,
  getMeeting,
  listMeetings,
  meetingTeams,
} from "../../server/meetings.ts";
import { studyLead, studyRoom, studyState } from "../../server/study.ts";
import { MAX_CHANGES, removeMember } from "../../server/team.ts";

const OWNER = "11111111-1111-4111-8111-111111111111";
const MEMBER = "22222222-2222-4222-8222-222222222222";
const MEMBER2 = "55555555-5555-4555-8555-555555555555";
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
    INSERT INTO users (id, email, name, email_verified, image) VALUES
      ('${OWNER}','owner@example.com','Olive Owner',1,'https://lh3.googleusercontent.com/a/olive'),
      ('${MEMBER}','member@example.com','Max Member',1,'https://evil.example.com/x.png'),
      ('${MEMBER2}','member2@example.com','Zed Member',1,NULL),
      ('${OUTSIDER}','out@example.com','Out Sider',1,NULL),
      ('${SOLO}','solo@example.com','Solo',1,NULL);
    INSERT INTO courses (id, title, published) VALUES ('c-a','Course A',1),('c-b','Course B',1);
    INSERT INTO plans (id,name,price_cents,currency,duration_months,published,seats) VALUES
      ('team','Team',49900,'inr',1,1,4),('one','One',49900,'inr',1,1,1);
    INSERT INTO plan_courses (plan_id, course_id) VALUES ('team','c-a'),('one','c-b');
    INSERT INTO subscriptions (user_id,plan_id,expires_at) VALUES
      ('${OWNER}','team','2999-01-01T00:00:00.000Z'),('${SOLO}','one','2999-01-01T00:00:00.000Z');
    INSERT INTO plan_members (owner_id, plan_id, email) VALUES
      ('${OWNER}','team','member@example.com'),('${OWNER}','team','member2@example.com');`);
  setEnv({ DB: d1, BETTER_AUTH_SECRET: "test-secret" });
});

const mine = { plan: "team" };
const theirs = { plan: "team", by: "owner@example.com" };
const rej = (p, re) => assert.rejects(p, (e) => re.test(e.message));
const make = (who, extra = {}) =>
  createMeeting(who, {
    ...(who === OWNER ? mine : theirs),
    title: "Skills lesson",
    course: "c-a",
    members: [],
    ...extra,
  });

test("a teammate sees the people they can pick (names and Google pictures only), not themselves", async () => {
  const { teams } = await meetingTeams(MEMBER);
  assert.equal(teams.length, 1);
  assert.equal(teams[0].planName, "Team");
  assert.deepEqual(
    teams[0].people.map((p) => p.name),
    ["Olive Owner", "Zed Member"],
  );
  assert.equal(
    teams[0].people[0].image,
    "https://lh3.googleusercontent.com/a/olive",
  );
  const owner = (await meetingTeams(OWNER)).teams[0].people;
  assert.equal(owner.find((p) => p.name === "Max Member").image, ""); // not a Google picture: dropped
  assert.ok(!JSON.stringify(teams[0].people).includes("@")); // no teammate email address is sent
  assert.deepEqual((await meetingTeams(OUTSIDER)).teams, []);
  assert.deepEqual((await meetingTeams(SOLO)).teams, []); // a single-seat plan is not a team
});

test("making a meeting: invited people see it, others do not", async () => {
  const { meeting } = await make(OWNER, { members: [MEMBER] });
  assert.equal(meeting.title, "Skills lesson");
  assert.equal(meeting.course.title, "Course A");
  assert.deepEqual(
    meeting.members.map((m) => m.name),
    ["Max Member"],
  );
  assert.match(meeting.id, /^[a-f0-9]{20}$/);
  assert.equal((await listMeetings(OWNER)).meetings.length, 1);
  assert.equal((await listMeetings(OWNER)).meetings[0].mine, true);
  const seen = await listMeetings(MEMBER);
  assert.equal(seen.meetings.length, 1);
  assert.equal(seen.meetings[0].mine, false);
  assert.equal((await listMeetings(MEMBER2)).meetings.length, 0); // on the team, but not picked
  assert.equal((await listMeetings(OUTSIDER)).meetings.length, 0);
});

test("a member can make a meeting too, with the buyer picked", async () => {
  const { meeting } = await make(MEMBER, { members: [OWNER] });
  assert.equal(meeting.creator.name, "Max Member");
  assert.equal((await listMeetings(OWNER)).meetings.length, 1);
});

test("checks: name, course, people, time, and being on a team", async () => {
  await rej(make(OWNER, { title: "   " }), /name/);
  await rej(make(OWNER, { title: "x".repeat(61) }), /name/);
  await rej(make(OWNER, { course: "c-b" }), /do not have this course/);
  await rej(make(OWNER, { course: "Bad Id" }), /Pick a course/);
  await rej(make(OWNER, { members: [OUTSIDER] }), /from your team/);
  await rej(make(OWNER, { members: [OWNER] }), /from your team/); // the creator is always in; picking self is not allowed
  await rej(make(OWNER, { startsAt: Date.now() - 3_600_000 }), /passed/);
  await rej(make(OWNER, { startsAt: Date.now() + 90 * 86_400_000 }), /60 days/);
  await rej(make(OWNER, { startsAt: "soon" }), /valid time/);
  await rej(
    make(OUTSIDER, { plan: "team", by: "owner@example.com" }),
    /active team plan/,
  );
  await rej(
    createMeeting(SOLO, { plan: "one", title: "x", course: "c-b" }),
    /active team plan/,
  );
  assert.equal((await listMeetings(OWNER)).meetings.length, 0);
});

test("one person can have 10 meetings open", async () => {
  for (let i = 0; i < 10; i++) await make(OWNER);
  await rej(make(OWNER), /10 meetings open/);
});

test("the link opens for picked people only, and the room opens 10 minutes before the start", async () => {
  const later = Date.now() + 60 * 60_000;
  const { meeting } = await make(OWNER, {
    startsAt: later,
    members: [MEMBER],
  });
  const target = { plan: `meeting:${meeting.id}` };
  // A picked person can read it (this is what the shared link does).
  assert.equal(
    (await getMeeting(MEMBER, { id: meeting.id })).meeting.title,
    "Skills lesson",
  );
  // A teammate who was not picked cannot, even with the link.
  await rej(getMeeting(MEMBER2, { id: meeting.id }), /not added/);
  // The room never asks for a name: the server says who "me" is (the caller's own account, not anyone else's).
  assert.equal((await getMeeting(MEMBER, { id: meeting.id })).me.id, MEMBER);
  assert.equal((await getMeeting(OWNER, { id: meeting.id })).me.id, OWNER);
  await rej(getMeeting(OUTSIDER, { id: meeting.id }), /only for the team/);
  await rej(getMeeting(SOLO, { id: meeting.id }), /only for the team/);
  await rej(getMeeting(OWNER, { id: "nope" }), /not found/);
  // The call and the lesson are refused until the waiting room opens.
  await rej(studyRoom(OWNER, target), /not opened/);
  await rej(studyState(MEMBER, target), /not opened/);
  d1.sqlite.exec(
    `UPDATE meetings SET starts_at = ${Date.now() + EARLY_MS - 5000}`,
  );
  const room = await studyRoom(OWNER, target);
  assert.equal(room.planName, "Skills lesson");
  assert.match(room.room, /^CourseOfAI-[0-9a-f]{32}$/);
  await rej(studyRoom(OUTSIDER, target), /only for the team/);
});

test("each meeting has its own follow-the-leader place, apart from the team room", async () => {
  const a = await make(OWNER, { members: [MEMBER] });
  const b = await make(OWNER, { members: [MEMBER] });
  const ta = { plan: `meeting:${a.meeting.id}` };
  const tb = { plan: `meeting:${b.meeting.id}` };
  await studyLead(OWNER, { ...ta, course: "c-a", lesson: 2, step: 3 });
  assert.equal((await studyState(MEMBER, ta)).session.lesson, 2);
  assert.equal((await studyState(MEMBER, tb)).session.live, false);
  assert.equal((await studyState(OWNER, mine)).session.live, false);
});

test("a meeting ends 4 hours after it starts", async () => {
  const { meeting } = await make(OWNER);
  d1.sqlite.exec(
    `UPDATE meetings SET starts_at = ${Date.now() - DURATION_MS - 1000}`,
  );
  assert.equal((await listMeetings(OWNER)).meetings.length, 0);
  await rej(getMeeting(OWNER, { id: meeting.id }), /ended/);
  await rej(studyRoom(OWNER, { plan: `meeting:${meeting.id}` }), /ended/);
});

test("a removed member loses the meeting on the next call", async () => {
  const { meeting } = await make(OWNER, { members: [MEMBER] });
  assert.equal((await listMeetings(MEMBER)).meetings.length, 1);
  d1.sqlite.exec("DELETE FROM plan_members WHERE email = 'member@example.com'");
  assert.equal((await listMeetings(MEMBER)).meetings.length, 0);
  await rej(getMeeting(MEMBER, { id: meeting.id }), /only for the team/);
});

test("only the maker (or the buyer) deletes a meeting, and its room goes with it", async () => {
  const { meeting } = await make(MEMBER, { members: [MEMBER2] });
  await rej(deleteMeeting(MEMBER2, { id: meeting.id }), /Only the person/);
  await rej(deleteMeeting(OUTSIDER, { id: meeting.id }), /Only the person/);
  await studyLead(MEMBER, {
    plan: `meeting:${meeting.id}`,
    course: "c-a",
    lesson: 1,
    step: 1,
  }).catch(() => {});
  await deleteMeeting(OWNER, { id: meeting.id }); // the buyer may
  assert.equal((await listMeetings(MEMBER)).meetings.length, 0);
  assert.equal(
    d1.sqlite.prepare("SELECT COUNT(*) n FROM meeting_members").get().n,
    0,
  );
  assert.equal(
    d1.sqlite.prepare("SELECT COUNT(*) n FROM study_sessions").get().n,
    0,
  );
  await deleteMeeting(OWNER, { id: meeting.id }); // deleting twice is fine
});

test("old meetings are swept away when a new one is made", async () => {
  const { meeting } = await make(OWNER);
  d1.sqlite.exec(
    `UPDATE meetings SET starts_at = ${Date.now() - 3 * 86_400_000}`,
  );
  d1.sqlite.exec(
    `INSERT INTO study_peers (owner_id, plan_id, peer, user_id, name, seen_at) VALUES ('${OWNER}','m-${meeting.id}','abcdef12','${OWNER}','x',1)`,
  );
  await make(OWNER);
  assert.equal(d1.sqlite.prepare("SELECT COUNT(*) n FROM meetings").get().n, 1);
  assert.equal(
    d1.sqlite.prepare("SELECT COUNT(*) n FROM study_peers").get().n,
    0,
  );
});

const n = (sql) => d1.sqlite.prepare(sql).get().n;

test("canDelete: the maker and the buyer, nobody else", async () => {
  const { meeting } = await make(MEMBER, { members: [MEMBER2, OWNER] });
  const as = async (who) =>
    (await listMeetings(who)).meetings.find((m) => m.id === meeting.id);
  assert.equal((await as(MEMBER)).canDelete, true); // the maker
  assert.equal((await as(OWNER)).canDelete, true); // the buyer of the team plan
  assert.equal((await as(MEMBER2)).canDelete, false); // just invited
  assert.equal((await as(OWNER)).mine, false);
});

test("removing a team member deletes the meetings they made and their seat in the others", async () => {
  const theirs = (await make(MEMBER, { members: [MEMBER2] })).meeting;
  const ownerMeeting = (await make(OWNER, { members: [MEMBER, MEMBER2] }))
    .meeting;
  d1.sqlite.exec(
    `INSERT INTO study_peers (owner_id, plan_id, peer, user_id, name, seen_at) VALUES ('${OWNER}','m-${theirs.id}','abcdef12','${MEMBER}','x',1);
     INSERT INTO study_signals (owner_id, plan_id, from_peer, to_peer, kind, payload, created_at) VALUES ('${OWNER}','m-${theirs.id}','abcdef12','abcdef12','ice','x',1);
     INSERT INTO study_sessions (owner_id, plan_id, host_id, updated_at) VALUES ('${OWNER}','m-${theirs.id}','${MEMBER}',1);`,
  );
  await removeMember(
    { id: OWNER },
    { plan: "team", email: "Member@Example.com" },
  );
  // The meeting MEMBER made is gone, with its people and its call rows.
  assert.deepEqual(
    d1.sqlite
      .prepare("SELECT id FROM meetings")
      .all()
      .map((r) => r.id),
    [ownerMeeting.id],
  );
  for (const t of ["study_peers", "study_signals", "study_sessions"])
    assert.equal(n(`SELECT COUNT(*) n FROM ${t}`), 0, t);
  // The buyer's meeting stays, without MEMBER's seat; MEMBER2's seat is untouched.
  assert.deepEqual(
    d1.sqlite
      .prepare("SELECT user_id FROM meeting_members WHERE meeting_id = ?")
      .all(ownerMeeting.id)
      .map((r) => r.user_id),
    [MEMBER2],
  );
});

test("a refused removal (change limit reached) deletes no meeting", async () => {
  const { meeting } = await make(MEMBER, { members: [MEMBER2] });
  for (let i = 0; i < MAX_CHANGES; i++)
    d1.sqlite.exec(
      `INSERT INTO plan_member_removals (owner_id, plan_id) VALUES ('${OWNER}','team')`,
    );
  await rej(
    removeMember({ id: OWNER }, { plan: "team", email: "member@example.com" }),
    /remove/i,
  );
  assert.equal(n("SELECT COUNT(*) n FROM meetings"), 1);
  assert.equal(n("SELECT COUNT(*) n FROM meeting_members"), 1);
  assert.equal((await listMeetings(MEMBER)).meetings[0].id, meeting.id);
});

test("listing sweeps ended meetings and meetings whose plan is gone", async () => {
  const ended = (await make(OWNER)).meeting;
  const orphan = (await make(OWNER)).meeting;
  const live = (await make(OWNER)).meeting;
  d1.sqlite.exec(
    `UPDATE meetings SET starts_at = ${Date.now() - 3 * 86_400_000} WHERE id = '${ended.id}';
     UPDATE meetings SET plan_id = 'deleted-plan' WHERE id = '${orphan.id}';
     INSERT INTO study_peers (owner_id, plan_id, peer, user_id, name, seen_at) VALUES ('${OWNER}','m-${ended.id}','abcdef12','${OWNER}','x',1);`,
  );
  const { meetings } = await listMeetings(OWNER);
  assert.deepEqual(
    meetings.map((m) => m.id),
    [live.id],
  );
  assert.deepEqual(
    d1.sqlite
      .prepare("SELECT id FROM meetings")
      .all()
      .map((r) => r.id),
    [live.id],
  );
  assert.equal(n("SELECT COUNT(*) n FROM study_peers"), 0);
  assert.equal(
    n(
      `SELECT COUNT(*) n FROM meeting_members WHERE meeting_id IN ('${ended.id}','${orphan.id}')`,
    ),
    0,
  );
});

test("removing a member still works when the meeting cleanup cannot run", async () => {
  await make(MEMBER);
  d1.sqlite.exec("DROP TABLE study_signals");
  const quiet = console.error;
  console.error = () => {};
  try {
    await removeMember(
      { id: OWNER },
      { plan: "team", email: "member@example.com" },
    );
  } finally {
    console.error = quiet;
  }
  assert.equal(
    n("SELECT COUNT(*) n FROM plan_members WHERE email = 'member@example.com'"),
    0,
  );
});
