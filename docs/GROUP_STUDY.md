# Group study (free live video call + learn together)

Team-plan members (the buyer and the people they added) get a live video call with the course lesson beside it.
Everything is our own: no outside meeting service, account, login or API key. Page: `/study?plan=<plan>[&by=<buyer email>]`;
the dashboard has no button for this team room; people meet through the Group study tab (meetings).

## The call (WebRTC, browser to browser)

- `apps/web/src/features/study/mesh.ts` is the engine: every browser connects straight to every other (a mesh), so video and
  sound never pass through a server. `StudyCall.tsx` draws the tiles and the mute / camera / share-screen buttons.
- Setup messages (offer, answer, network candidates) go through our own backend: `functions/api/study-rtc.ts` ->
  `server/rtc.ts`, stored briefly in D1 (`study_peers`, `study_signals`, migration 0018). Same team check as the rest
  (`teamOf` in `server/study.ts`), a peer id only works for the account that joined with it, messages are size-limited.
- Tiles work like Google Meet: camera off shows the person's Google profile picture in a circle (the server passes on only a
  `https://*.googleusercontent.com` address, `safeImage` in `server/rtc.ts`, stored in `study_peers.image`, migration 0019);
  a muted person gets a crossed-out microphone badge; a person who is speaking gets a blue edge and the badge turns into moving
  bars. Muted/camera state travels on a direct WebRTC data channel (`mesh.ts`); speaking is measured in each browser from the
  tile's own sound (`useSpeaking` in `StudyCall.tsx`, threshold 0.02), so a muted person never shows as speaking.
- The room holds at most 6 people (`MAX_PEERS`): every extra person adds a stream for each other person.
- Free STUN servers (Google, no account) help browsers find each other. There is no TURN relay, so on a few strict
  networks (some mobile carriers, office firewalls) two people cannot connect; that tile says "could not connect".
- Polling: 1.2 s while someone is connecting, 5 s once everybody is connected. A person who is not listed twice in a row
  is dropped; the server forgets a silent person after 30 s (`PEER_LEASE_MS`).

## Follow the leader

- Nobody types a name in the room: it is the Google account name (`me` in the `meeting_get` and `study_room` answers).
- A meeting already has its course, so the room has no course picker. The person who made the meeting leads it
  automatically as soon as they join (once, and only when nobody else is leading; "Stop leading" is respected). A
  teammate who arrives first sees "Waiting for <host>" and can press "Lead the lesson" if the host is late. An old
  team-plan room (no meeting) still has the course picker.
- Everyone else's lesson follows the leader's lesson and step
  (`study_sessions`, migration 0017: numbers only, no content). Heartbeat 12 s, lease 45 s (`LEASE_MS`), follower poll 5 s.
- After the server saves a new place, the leader sends `{ changed: true }` on the call's data channel (`mesh.ts`), and
  followers ask the server at once (`asker.ts`, never closer than 2 s apart). The ping carries no lesson or step, so
  the server stays the only authority. Anyone not connected by WebRTC still gets the change from the 5 s poll.
- Lessons still open in order for each person (`VISUAL_OPENS_IN_ORDER` in `server/visual.ts`): a follower who has not
  finished the earlier quizzes sees the normal "locked" message for the leader's lesson.
- Server actions `study_room`, `study_state`, `study_lead` in `server/account.ts` (`server/study.ts`).

## When a meeting is deleted

A meeting, its `meeting_members` rows and its room rows (`study_peers`, `study_signals`, `study_sessions` with
`plan_id = 'm-<id>'`) always go together. It happens when:

- the **maker or the buyer of the team plan** presses Delete (`meeting_delete`; the page shows the button when
  `canDelete` is true);
- the buyer **removes a team member** (`team_remove`): the meetings that person made on that team are deleted and their
  seat in the others is dropped. This is a separate step after the removal, so it can never block the removal;
- the learner **deletes their account** (see `ACCOUNT_PAGE.md`);
- the **sweep** runs (when anyone makes or lists meetings): meetings that started more than 2 days ago, and meetings whose
  team plan no longer exists.

## Other

- `_headers` and `server/coursePage.ts` allow the camera, microphone and screen capture for our own pages (`(self)`). Keep identical.
- Tests: `tests/backend/study.test.mjs`, `tests/backend/rtc.test.mjs` (in `npm run test:payments`).
- Deploy: run `npm run db:migrate` once (migrations 0017, 0018 and 0019), then `npm run deploy`.

- Speaker first: after about a second of talking, that person's tile moves to the top (CSS `order`, in `StudyCall.tsx`).
- Leader's selection: sent over the call's data channel as `{ mark: { text, nth } }` and highlighted by `mark.ts`.
  A page uses it only from the peer the server marks `lead` (`rtc_join` / `rtc_poll`), and only while following.
  A ping from someone not yet marked `lead` brings the next `rtc_poll` forward (at least 1 s after the last one).
