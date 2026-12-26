// The group-study video call engine. Every person's browser connects straight to every other person's browser
// (WebRTC, a "mesh"), so video and sound never pass through any server. The only server work is passing the short
// setup messages through our own backend (/api/study-rtc), so the only login is this website's own.
//
// Limits to know about: each person sends their video once per other person, so the room is capped at 6 (set in the
// server), and the free public STUN servers below can only find a direct route; on a few strict networks (some
// mobile carriers and office firewalls) two people cannot reach each other and that tile says so.

import { cleanMark, type Mark } from "./mark";

export type PeerState = "connecting" | "connected" | "failed";
export type PeerView = {
  id: string;
  name: string;
  image: string; // their Google profile picture (shown while their camera is off), or ""
  stream: MediaStream | null;
  state: PeerState;
  mic: boolean; // false = muted
  cam: boolean; // false = camera off
};

const ICE: RTCConfiguration = {
  iceServers: [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  ],
};
const FAST_MS = 1200; // while someone is still connecting
const SLOW_MS = 5000; // once everybody is connected: just presence and new people
const MIN_GAP_MS = 1000; // pings can bring a poll forward, but never closer than this to the last one

type Failure = Error & { status?: number };
type Listed = { peer: string; name: string; image: string; lead?: number };
type Signal = { id: number; from: string; kind: string; payload: string };
type Entry = {
  pc: RTCPeerConnection;
  name: string;
  image: string;
  chan: RTCDataChannel | null; // direct channel for small notes such as "I muted"
  mic: boolean;
  cam: boolean;
  stream: MediaStream | null;
  state: PeerState;
  initiator: boolean;
  remoteSet: boolean;
  queued: RTCIceCandidateInit[];
  missed: number; // polls in a row that did not list this person
  lead: boolean; // the server says this person is leading the lesson
  mark: Mark | null; // the text they have selected (shown only if they lead)
};

const randomHex = (bytes: number) =>
  [...crypto.getRandomValues(new Uint8Array(bytes))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

export class Mesh {
  readonly id = randomHex(8);
  private peers = new Map<string, Entry>();
  private after = 0;
  private stopped = false;
  private polling = false; // a poll is on its way
  private wanted = false; // a ping asked for the next poll early
  private lastPoll = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private outbox: Promise<unknown> = Promise.resolve();
  private failures = 0;
  private local: MediaStream | null = null;
  private screen: MediaStreamTrack | null = null;
  private self = { mic: true, cam: true };
  private myMark: Mark | null = null;

  constructor(
    private o: {
      plan: string;
      by: string | null;
      name: string;
      onChange: (peers: PeerView[]) => void;
      onFatal: (message: string) => void;
      /** Someone says the lesson's place changed: ask the server. */
      onPing: () => void;
      /** The text the leader has selected, or null. */
      onMark: (mark: Mark | null) => void;
    },
  ) {}

  // ---- server calls ----
  private async call<T>(
    action: string,
    extra: Record<string, unknown> = {},
    keepalive = false,
  ): Promise<T> {
    const res = await fetch("/api/study-rtc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      keepalive,
      body: JSON.stringify({
        action,
        plan: this.o.plan,
        ...(this.o.by ? { by: this.o.by } : {}),
        peer: this.id,
        ...extra,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
    } & T;
    if (!res.ok) {
      const e: Failure = new Error(data.error || "Could not reach the server.");
      e.status = res.status;
      throw e;
    }
    return data;
  }

  private send(to: string, kind: "offer" | "answer" | "ice", body: unknown) {
    // One at a time and in order, so an offer always arrives before its network candidates.
    this.outbox = this.outbox
      .then(() =>
        this.call("rtc_signal", { to, kind, payload: JSON.stringify(body) }),
      )
      .catch(() => undefined); // a lost candidate is not fatal; a lost offer shows as "connecting" and is retried by the next join
  }

  // ---- lifecycle ----
  async start(local: MediaStream | null): Promise<{ image: string }> {
    this.local = local;
    const r = await this.call<{ peers: Listed[]; image?: string }>("rtc_join", {
      name: this.o.name,
    });
    for (const p of r.peers)
      this.ensure(p.peer, p.name, p.image).lead = !!p.lead;
    this.emit();
    this.schedule();
    return { image: r.image ?? "" };
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    for (const e of this.peers.values()) e.pc.close();
    this.peers.clear();
    this.call("rtc_leave", {}, true).catch(() => undefined);
  }

  // There is only ever one timer and one poll: a poll that is on its way sets the next timer itself.
  private schedule() {
    if (this.stopped || this.polling) return;
    clearTimeout(this.timer);
    const busy = [...this.peers.values()].some((e) => e.state === "connecting");
    const wait = this.wanted
      ? Math.max(0, this.lastPoll + MIN_GAP_MS - Date.now())
      : busy
        ? FAST_MS
        : SLOW_MS;
    this.timer = setTimeout(() => void this.tick(), wait);
  }

  private async tick() {
    if (this.stopped) return;
    this.polling = true;
    this.wanted = false;
    this.lastPoll = Date.now();
    try {
      const r = await this.call<{
        peers: Listed[];
        signals: Signal[];
      }>("rtc_poll", { after: this.after });
      this.failures = 0;
      for (const s of r.signals) {
        this.after = Math.max(this.after, s.id);
        await this.onSignal(s).catch(() => undefined);
      }
      const here = new Set(r.peers.map((p) => p.peer));
      for (const p of r.peers)
        this.ensure(p.peer, p.name, p.image).lead = !!p.lead;
      // Someone the server no longer lists, twice in a row, has left: close their tile (even if their last bit of
      // video is still arriving).
      for (const [id, e] of this.peers) {
        e.missed = here.has(id) ? 0 : e.missed + 1;
        if (e.missed >= 2) this.drop(id);
      }
      this.emit();
      this.polling = false;
    } catch (err) {
      this.polling = false;
      const status = (err as Failure).status;
      if (status === 404) {
        // The server forgot this seat (a long sleep, say): take a seat again.
        try {
          await this.call("rtc_join", { name: this.o.name });
        } catch (e) {
          this.o.onFatal((e as Error).message);
          return;
        }
      } else if (status === 403 || status === 409) {
        this.o.onFatal((err as Error).message);
        return;
      } else if (++this.failures >= (status === 401 ? 3 : 6)) {
        // One "please log in" can be a passing server fault, so the call only ends if it keeps coming.
        this.o.onFatal(
          status === 401
            ? (err as Error).message
            : "The connection to the server was lost.",
        );
        return;
      }
    }
    this.schedule();
  }

  // ---- one connection per other person ----
  private ensure(id: string, name: string, image = ""): Entry {
    const have = this.peers.get(id);
    if (have) {
      if (name) have.name = name;
      if (image) have.image = image;
      return have;
    }
    const pc = new RTCPeerConnection(ICE);
    // The smaller id makes the offer, so two people never offer at once.
    const e: Entry = {
      pc,
      name,
      image,
      chan: null,
      mic: true,
      cam: true,
      stream: null,
      state: "connecting",
      initiator: this.id < id,
      remoteSet: false,
      queued: [],
      missed: 0,
      lead: false,
      mark: null,
    };
    this.peers.set(id, e);
    pc.onicecandidate = (ev) => {
      if (ev.candidate) this.send(id, "ice", ev.candidate.toJSON());
    };
    // Small notes ("I muted", "my camera is off") travel on a direct channel; the offering side opens it.
    if (e.initiator) this.watch(e, pc.createDataChannel("state"));
    else pc.ondatachannel = (ev) => this.watch(e, ev.channel);
    pc.ontrack = (ev) => {
      e.stream = ev.streams[0] ?? e.stream ?? new MediaStream();
      if (!ev.streams[0]) e.stream.addTrack(ev.track);
      this.emit();
    };
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      e.state =
        s === "connected"
          ? "connected"
          : s === "failed"
            ? "failed"
            : "connecting";
      if (s === "closed") this.peers.delete(id);
      this.emit();
      if (s === "connected") this.schedule(); // calmer polling once everybody is connected
    };
    if (e.initiator) void this.offer(id, e);
    return e;
  }

  private watch(e: Entry, chan: RTCDataChannel) {
    e.chan = chan;
    chan.onopen = () => this.tell(chan);
    if (chan.readyState === "open") this.tell(chan);
    chan.onmessage = (ev) => {
      try {
        const m = JSON.parse(String(ev.data)) as {
          mic?: unknown;
          cam?: unknown;
          changed?: unknown;
          mark?: unknown;
        };
        if (m.mark !== undefined) {
          e.mark = cleanMark(m.mark);
          return this.emit();
        }
        // Only a nudge: it carries no lesson or step, so nobody can fake the leader's place.
        if (m.changed === true) {
          // Perhaps a new leader: ask who leads now, so their selection can be shown without waiting.
          if (!e.lead) {
            this.wanted = true;
            this.schedule();
          }
          return this.o.onPing();
        }
        if (typeof m.mic === "boolean") e.mic = m.mic;
        if (typeof m.cam === "boolean") e.cam = m.cam;
        this.emit();
      } catch {
        /* not a note we know: ignore */
      }
    };
  }

  private tell(chan: RTCDataChannel) {
    if (chan.readyState !== "open") return;
    chan.send(JSON.stringify(this.self));
    // Someone who has just connected also gets what I have selected.
    if (this.myMark) chan.send(JSON.stringify({ mark: this.myMark }));
  }

  /** Tell everybody whether this person's microphone and camera are on (the tiles show it). */
  setState(mic: boolean, cam: boolean) {
    this.self = { mic, cam };
    for (const e of this.peers.values()) if (e.chan) this.tell(e.chan);
  }

  /** Show my selection to the others. They only use it if the server says I am the leader. */
  setMark(mark: Mark | null) {
    if (!mark && !this.myMark) return;
    this.myMark = mark;
    for (const e of this.peers.values()) this.sendMark(e);
  }

  private sendMark(e: Entry) {
    if (e.chan?.readyState === "open")
      e.chan.send(JSON.stringify({ mark: this.myMark ?? false }));
  }

  /** Tell everybody connected that the lesson's place changed on the server. */
  ping() {
    for (const e of this.peers.values())
      if (e.chan?.readyState === "open")
        e.chan.send(JSON.stringify({ changed: true }));
  }

  private outTracks() {
    const audio = this.local?.getAudioTracks()[0] ?? null;
    const video = this.screen ?? this.local?.getVideoTracks()[0] ?? null;
    return [audio, video].filter((t): t is MediaStreamTrack => !!t);
  }

  private async offer(id: string, e: Entry) {
    // Always ask for audio and video back, even when this person has no camera or microphone.
    for (const kind of ["audio", "video"] as const) {
      const t = this.outTracks().find((x) => x.kind === kind);
      if (t && this.local) e.pc.addTrack(t, this.local);
      else e.pc.addTransceiver(kind, { direction: "recvonly" });
    }
    await e.pc.setLocalDescription(await e.pc.createOffer());
    this.send(id, "offer", e.pc.localDescription);
  }

  private async onSignal(s: Signal) {
    const body = JSON.parse(s.payload);
    const e = this.ensure(s.from, "");
    if (s.kind === "offer") {
      if (e.initiator) return; // both cannot offer; ignore a stray one
      await e.pc.setRemoteDescription(body);
      e.remoteSet = true;
      // Add our own camera and microphone to the transceivers the offer created, then answer.
      for (const t of this.outTracks())
        if (this.local) e.pc.addTrack(t, this.local);
      await e.pc.setLocalDescription(await e.pc.createAnswer());
      this.send(s.from, "answer", e.pc.localDescription);
      await this.flush(e);
    } else if (s.kind === "answer") {
      if (!e.initiator || e.remoteSet) return;
      await e.pc.setRemoteDescription(body);
      e.remoteSet = true;
      await this.flush(e);
    } else if (s.kind === "ice") {
      if (e.remoteSet) await e.pc.addIceCandidate(body).catch(() => undefined);
      else e.queued.push(body);
    }
  }

  private async flush(e: Entry) {
    for (const c of e.queued.splice(0))
      await e.pc.addIceCandidate(c).catch(() => undefined);
  }

  private drop(id: string) {
    this.peers.get(id)?.pc.close();
    this.peers.delete(id);
  }

  private emit() {
    this.o.onMark(
      [...this.peers.values()].find((e) => e.lead && e.mark)?.mark ?? null,
    );
    this.o.onChange(
      [...this.peers].map(([id, e]) => ({
        id,
        name: e.name,
        image: e.image,
        stream: e.stream,
        state: e.state,
        mic: e.mic,
        cam: e.cam,
      })),
    );
  }

  // ---- controls ----
  /** Share the screen instead of the camera (and back). Resolves to whether the screen is being shared now. */
  async toggleScreen(onEnded: () => void): Promise<boolean> {
    if (this.screen) {
      this.screen.stop();
      this.useVideo(this.local?.getVideoTracks()[0] ?? null);
      this.screen = null;
      return false;
    }
    const shot = await navigator.mediaDevices.getDisplayMedia({ video: true });
    const track = shot.getVideoTracks()[0]!;
    this.screen = track;
    this.useVideo(track);
    track.onended = () => {
      if (this.screen !== track) return;
      this.screen = null;
      this.useVideo(this.local?.getVideoTracks()[0] ?? null);
      onEnded();
    };
    return true;
  }

  private useVideo(track: MediaStreamTrack | null) {
    for (const e of this.peers.values())
      for (const t of e.pc.getTransceivers())
        if (t.receiver.track.kind === "video" && t.sender)
          void t.sender.replaceTrack(track).catch(() => undefined);
  }
}
