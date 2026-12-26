// Group study call signalling: who may join, who may message whom, the seat limit. Real server code + real SQLite.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createD1 } from "../shims/d1-sqlite.mjs";
import { setEnv } from "../../server/env.ts";
import {
  rtcJoin,
  rtcPoll,
  rtcSignal,
  rtcLeave,
  clearRtcCache,
  safeImage,
  MAX_PEERS,
  PEER_LEASE_MS,
} from "../../server/rtc.ts";

const OWNER = "11111111-1111-4111-8111-111111111111";
const MEMBER = "22222222-2222-4222-8222-222222222222";
const OUTSIDER = "33333333-3333-4333-8333-333333333333";
const A = "aaaaaaaaaaaaaaaa";
const B = "bbbbbbbbbbbbbbbb";
let d1;

beforeEach(() => {
  clearRtcCache();
  d1 = createD1();
  for (const f of readdirSync(new URL("../../migrations/", import.meta.url))
    .filter((n) => n.endsWith(".sql"))
    .sort())
    d1.sqlite.exec(
      readFileSync(new URL(`../../migrations/${f}`, import.meta.url), "utf8"),
    );
  d1.sqlite.exec(`
    INSERT INTO users (id, email) VALUES ('${OWNER}','owner@example.com'),('${MEMBER}','member@example.com'),('${OUTSIDER}','out@example.com');
    UPDATE users SET name = 'Raj' WHERE id = '${OWNER}';
    UPDATE users SET name = 'Priya' WHERE id = '${MEMBER}';
    INSERT INTO courses (id, title, published) VALUES ('c-a','A',1);
    INSERT INTO plans (id,name,price_cents,currency,duration_months,published,seats) VALUES ('team','Team',49900,'inr',1,1,9);
    INSERT INTO plan_courses (plan_id, course_id) VALUES ('team','c-a');
    INSERT INTO subscriptions (user_id,plan_id,expires_at) VALUES ('${OWNER}','team','2999-01-01T00:00:00.000Z');
    INSERT INTO plan_members (owner_id, plan_id, email) VALUES ('${OWNER}','team','member@example.com');`);
  setEnv({ DB: d1, BETTER_AUTH_SECRET: "test-secret" });
});

const mine = { plan: "team" };
const theirs = { plan: "team", by: "owner@example.com" };
const rej = (p, re) => assert.rejects(p, (e) => re.test(e.message));

test("join, see each other, exchange a message, read it once", async () => {
  const a = await rtcJoin(OWNER, { ...mine, peer: A, name: "Raj" });
  assert.deepEqual(a.peers, []);
  const b = await rtcJoin(MEMBER, { ...theirs, peer: B, name: "Priya" });
  assert.deepEqual(b.peers, [{ peer: A, name: "Raj", image: "", lead: 0 }]);
  await rtcSignal(MEMBER, {
    ...theirs,
    peer: B,
    to: A,
    kind: "offer",
    payload: "sdp-1",
  });
  const p = await rtcPoll(OWNER, { ...mine, peer: A, after: 0 });
  assert.deepEqual(p.peers, [{ peer: B, name: "Priya", image: "", lead: 0 }]);
  assert.equal(p.signals.length, 1);
  assert.equal(p.signals[0].from, B);
  assert.equal(p.signals[0].payload, "sdp-1");
  // Reading with `after` removes what was delivered.
  const again = await rtcPoll(OWNER, {
    ...mine,
    peer: A,
    after: p.signals[0].id,
  });
  assert.equal(again.signals.length, 0);
  assert.equal(
    d1.sqlite.prepare("SELECT COUNT(*) n FROM study_signals").get().n,
    0,
  );
});

test("outsiders cannot join; a peer id only works for the account that joined with it", async () => {
  await rej(rtcJoin(OUTSIDER, { ...mine, peer: A }), /active team plan/);
  await rtcJoin(OWNER, { ...mine, peer: A });
  await rtcJoin(MEMBER, { ...theirs, peer: B });
  // The member tries to speak or poll as the owner's peer.
  await rej(
    rtcSignal(MEMBER, { ...theirs, peer: A, to: B, kind: "ice", payload: "x" }),
    /Join the call again/,
  );
  await rej(
    rtcPoll(MEMBER, { ...theirs, peer: A, after: 0 }),
    /Join the call again/,
  );
  // Nor can the member take over the owner's peer id by joining with it.
  await rej(rtcJoin(MEMBER, { ...theirs, peer: A }), /full|again/);
});

test("messages go only to a live peer of the same team, and are validated", async () => {
  await rtcJoin(OWNER, { ...mine, peer: A });
  await rtcJoin(MEMBER, { ...theirs, peer: B });
  await rej(
    rtcSignal(OWNER, { ...mine, peer: A, to: A, kind: "offer", payload: "x" }),
    /Invalid message/,
  );
  await rej(
    rtcSignal(OWNER, { ...mine, peer: A, to: B, kind: "bogus", payload: "x" }),
    /Invalid message/,
  );
  await rej(
    rtcSignal(OWNER, { ...mine, peer: A, to: B, kind: "offer", payload: "" }),
    /Invalid message/,
  );
  await rej(
    rtcSignal(OWNER, {
      ...mine,
      peer: A,
      to: B,
      kind: "offer",
      payload: "x".repeat(12001),
    }),
    /Invalid message/,
  );
  await rej(
    rtcSignal(OWNER, {
      ...mine,
      peer: "NOT-HEX",
      to: B,
      kind: "offer",
      payload: "x",
    }),
    /Invalid peer/,
  );
  // A peer that is not in the call: stored nowhere.
  await rtcSignal(OWNER, {
    ...mine,
    peer: A,
    to: "cccccccccccccccc",
    kind: "offer",
    payload: "x",
  });
  assert.equal(
    d1.sqlite.prepare("SELECT COUNT(*) n FROM study_signals").get().n,
    0,
  );
});

test("a call holds at most MAX_PEERS people; a second tab of the same account replaces the first", async () => {
  const ids = Array.from(
    { length: MAX_PEERS },
    (_, i) => `${String(i).padStart(2, "0")}aaaaaaaaaaaaaa`,
  );
  d1.sqlite.exec(
    ids
      .map(
        (p, i) =>
          `INSERT INTO study_peers (owner_id, plan_id, peer, user_id, name, seen_at) VALUES ('${OWNER}','team','${p}','u${i}','',${Date.now()})`,
      )
      .join(";"),
  );
  await rej(rtcJoin(MEMBER, { ...theirs, peer: B }), /full/);
  // Free one seat: the member gets in.
  d1.sqlite.exec(`DELETE FROM study_peers WHERE peer = '${ids[0]}'`);
  await rtcJoin(MEMBER, { ...theirs, peer: B });
  // Same account, new tab: the old tab's seat is gone, the count does not grow.
  await rtcJoin(MEMBER, { ...theirs, peer: "dddddddddddddddd" });
  assert.equal(
    d1.sqlite
      .prepare("SELECT COUNT(*) n FROM study_peers WHERE user_id = ?")
      .get(MEMBER).n,
    1,
  );
  await rej(
    rtcPoll(MEMBER, { ...theirs, peer: B, after: 0 }),
    /Join the call again/,
  );
});

test("quiet peers drop out; leaving removes the seat and its messages; removed members are refused", async () => {
  await rtcJoin(OWNER, { ...mine, peer: A });
  await rtcJoin(MEMBER, { ...theirs, peer: B });
  d1.sqlite.exec(
    `UPDATE study_peers SET seen_at = ${Date.now() - PEER_LEASE_MS - 1000} WHERE peer = '${B}'`,
  );
  assert.deepEqual(
    (await rtcPoll(OWNER, { ...mine, peer: A, after: 0 })).peers,
    [],
  );
  await rtcLeave(OWNER, { ...mine, peer: A });
  assert.equal(
    d1.sqlite
      .prepare("SELECT COUNT(*) n FROM study_peers WHERE peer = ?")
      .get(A).n,
    0,
  );
  d1.sqlite.exec("DELETE FROM plan_members");
  clearRtcCache(); // the page's check is remembered for a few seconds; this is "after those seconds"
  await rej(rtcJoin(MEMBER, { ...theirs, peer: B }), /active team plan/);
});

test("profile pictures: only a Google picture address is passed on, to the others and back to me", async () => {
  const ok = "https://lh3.googleusercontent.com/a/abc=s96-c";
  for (const bad of [
    "http://lh3.googleusercontent.com/a/x",
    "https://evil.example.com/a.png",
    "https://googleusercontent.com.evil.com/a.png",
    "https://user:pw@lh3.googleusercontent.com/a.png",
    "javascript:alert(1)",
    "https://lh3.googleusercontent.com/" + "x".repeat(400),
    "",
    null,
  ])
    assert.equal(safeImage(bad), "");
  assert.equal(safeImage(ok), ok);
  d1.sqlite.exec(
    `UPDATE users SET image = '${ok}' WHERE id = '${OWNER}'; UPDATE users SET image = 'https://evil.example.com/x.png' WHERE id = '${MEMBER}'`,
  );
  const a = await rtcJoin(OWNER, { ...mine, peer: A, name: "Raj" });
  assert.equal(a.image, ok);
  const b = await rtcJoin(MEMBER, { ...theirs, peer: B, name: "Priya" });
  assert.equal(b.image, "");
  assert.deepEqual(b.peers, [{ peer: A, name: "Raj", image: ok, lead: 0 }]);
});

test("only the person leading the lesson is marked as leader, and only while the lead is alive", async () => {
  await rtcJoin(OWNER, { ...mine, peer: A });
  await rtcJoin(MEMBER, { ...theirs, peer: B });
  const seenBy = async (who, args) =>
    (await rtcPoll(who, { ...args, after: 0 })).peers[0].lead;
  const lead = (host, at) =>
    d1.sqlite
      .prepare(
        `INSERT OR REPLACE INTO study_sessions (owner_id, plan_id, host_id, updated_at) VALUES ('${OWNER}','team',?,?)`,
      )
      .run(host, at);
  lead(OWNER, Date.now());
  assert.equal(await seenBy(MEMBER, { ...theirs, peer: B }), 1);
  assert.equal(await seenBy(OWNER, { ...mine, peer: A }), 0);
  lead(OWNER, Date.now() - 60_000);
  assert.equal(await seenBy(MEMBER, { ...theirs, peer: B }), 0);
});
