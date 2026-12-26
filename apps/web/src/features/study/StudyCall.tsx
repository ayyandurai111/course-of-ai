// The video call tiles and controls of the group-study page (engine: mesh.ts). No outside service is used.
import {
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  useCallback,
} from "react";
import type { Mark } from "./mark";
import Icon from "../../components/Icon";
import { Mesh, type PeerView } from "./mesh";

// Small pictures, 15 frames a second: enough to see faces, and it keeps six people on a normal home connection.
async function getMedia(): Promise<{
  stream: MediaStream | null;
  note: string | null;
}> {
  const md = navigator.mediaDevices;
  if (!md?.getUserMedia)
    return {
      stream: null,
      note: "This browser cannot use the camera here. You can still watch and listen.",
    };
  try {
    return {
      stream: await md.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: {
          width: { ideal: 320 },
          height: { ideal: 240 },
          frameRate: { ideal: 15 },
        },
      }),
      note: null,
    };
  } catch {
    /* no camera, or it was refused: try the microphone alone */
  }
  try {
    return {
      stream: await md.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      }),
      note: "Your camera is not available, so others hear you but do not see you.",
    };
  } catch {
    return {
      stream: null,
      note: "Camera and microphone are blocked, so you can watch and listen only. Allow them in the address bar to be heard.",
    };
  }
}

// One shared audio context: it listens to each tile's sound to tell who is speaking. Nothing is played from it.
let audio: AudioContext | null = null;
function audioContext() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  return audio;
}

// True while this stream's sound is loud enough to be someone speaking (it holds for half a second, so it does not flicker).
function useSpeaking(stream: MediaStream | null, active: boolean) {
  const [on, setOn] = useState(false);
  const key = stream
    ?.getAudioTracks()
    .map((t) => t.id)
    .join();
  useEffect(() => {
    const tracks = stream?.getAudioTracks() ?? [];
    if (!stream || !active || tracks.length === 0) {
      setOn(false);
      return;
    }
    const ctx = audioContext();
    const src = ctx.createMediaStreamSource(new MediaStream(tracks));
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    let hold = 0;
    const timer = setInterval(() => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      if (Math.sqrt(sum / buf.length) > 0.02) hold = 5;
      else if (hold > 0) hold--;
      setOn(hold > 0);
    }, 100);
    return () => {
      clearInterval(timer);
      src.disconnect();
      setOn(false);
    };
  }, [stream, key, active]);
  return on;
}

// A Google-Meet-style tile. Camera off: the person's Google picture in a circle. Muted: a crossed-out microphone.
// Speaking: the microphone turns into moving bars and the tile gets a blue edge.
function Tile({
  stream,
  name,
  image,
  status,
  self,
  mic,
  cam,
  id = "",
  order,
  onSpeaking,
}: {
  id?: string;
  order?: number;
  onSpeaking?: (id: string, on: boolean) => void;
  stream: MediaStream | null;
  name: string;
  image: string;
  status?: string;
  self?: boolean;
  mic: boolean;
  cam: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream)
      ref.current.srcObject = stream;
  }, [stream]);
  const speaking = useSpeaking(stream, mic);
  useEffect(() => onSpeaking?.(id, speaking), [id, speaking, onSpeaking]);
  const showVideo = !!stream && stream.getVideoTracks().length > 0 && cam;
  return (
    <figure
      style={{ order }}
      className={
        "call-tile" + (self ? " self" : "") + (speaking ? " speaking" : "")
      }
    >
      <video ref={ref} autoPlay playsInline muted={self} hidden={!showVideo} />
      {!showVideo &&
        (image && !broken ? (
          <img
            className="call-avatar"
            src={image}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
          />
        ) : (
          <span className="call-avatar">
            {(name.trim()[0] ?? "?").toUpperCase()}
          </span>
        ))}
      {!mic ? (
        <span className="call-badge muted-badge" title="Muted">
          <Icon name="micOff" />
        </span>
      ) : speaking ? (
        <span className="call-badge speaking-badge" title="Speaking">
          <i />
          <i />
          <i />
        </span>
      ) : null}
      <figcaption>
        {name || "Learner"}
        {self ? " (you)" : ""}
        {status ? <small> · {status}</small> : null}
      </figcaption>
    </figure>
  );
}

export default function StudyCall({
  plan,
  by,
  name,
  pinger,
  onPing,
  marker,
  onMark,
}: {
  plan: string;
  by: string | null;
  name: string;
  /** Filled in here: call it to tell the others that the lesson's place changed. */
  pinger: MutableRefObject<() => void>;
  onPing: () => void;
  /** Filled in here: call it with the text I selected. */
  marker: MutableRefObject<(mark: Mark | null) => void>;
  onMark: (mark: Mark | null) => void;
}) {
  const [peers, setPeers] = useState<PeerView[]>([]);
  const [local, setLocal] = useState<MediaStream | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [myImage, setMyImage] = useState("");
  const mesh = useRef<Mesh | null>(null);
  const nameRef = useRef(name);
  const onPingRef = useRef(onPing);
  onPingRef.current = onPing;
  const onMarkRef = useRef(onMark);
  onMarkRef.current = onMark;

  // Whoever is talking moves to the top. Only after about a second of talking (a cough should not reshuffle the
  // call), and the tiles are reordered with CSS so no video restarts.
  const [recent, setRecent] = useState<string[]>([]);
  const waiting = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const speak = useCallback((id: string, on: boolean) => {
    clearTimeout(waiting.current.get(id));
    if (on)
      waiting.current.set(
        id,
        setTimeout(
          () =>
            setRecent((r) =>
              r[0] === id ? r : [id, ...r.filter((x) => x !== id)],
            ),
          900,
        ),
      );
  }, []);

  useEffect(() => {
    let dead = false;
    let stream: MediaStream | null = null;
    const m = new Mesh({
      plan,
      by,
      name: nameRef.current,
      onChange: (p) => !dead && setPeers(p),
      onFatal: (msg) => !dead && setFatal(msg),
      onPing: () => !dead && onPingRef.current(),
      onMark: (mark) => !dead && onMarkRef.current(mark),
    });
    marker.current = (mark) => m.setMark(mark);
    pinger.current = () => m.ping();
    (async () => {
      const got = await getMedia();
      stream = got.stream;
      if (dead) return stream?.getTracks().forEach((t) => t.stop());
      setLocal(stream);
      setNote(got.note);
      mesh.current = m;
      try {
        setMyImage((await m.start(stream)).image);
      } catch (e) {
        if (!dead) setFatal((e as Error).message);
      }
    })();
    const bye = () => m.stop();
    window.addEventListener("pagehide", bye);
    return () => {
      dead = true;
      pinger.current = () => {};
      marker.current = () => {};
      onMarkRef.current(null);
      window.removeEventListener("pagehide", bye);
      m.stop();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [plan, by, pinger, marker]);

  // Everybody's tile shows my microphone and camera: sharing the screen counts as the camera being on.
  useEffect(() => {
    mesh.current?.setState(
      !!local?.getAudioTracks().length && mic,
      !!local?.getVideoTracks().length && (cam || sharing),
    );
  }, [local, mic, cam, sharing]);

  const toggle = (kind: "audio" | "video") => {
    const t = (
      kind === "audio" ? local?.getAudioTracks() : local?.getVideoTracks()
    )?.[0];
    if (!t) return;
    t.enabled = !t.enabled;
    if (kind === "audio") setMic(t.enabled);
    else setCam(t.enabled);
  };
  const share = async () => {
    try {
      setSharing(
        (await mesh.current?.toggleScreen(() => setSharing(false))) ?? false,
      );
    } catch {
      /* the person closed the picker: nothing changes */
    }
  };

  if (fatal)
    return (
      <p className="error" role="alert">
        {fatal}
      </p>
    );
  const canShare =
    typeof navigator.mediaDevices?.getDisplayMedia === "function";
  const hasAudio = !!local?.getAudioTracks().length;
  const hasVideo = !!local?.getVideoTracks().length;
  return (
    <div className="call">
      <div className="call-grid">
        <Tile
          stream={local}
          name={name}
          image={myImage}
          self
          mic={!!local?.getAudioTracks().length && mic}
          cam={cam}
        />
        {peers.map((p) => (
          <Tile
            key={p.id}
            id={p.id}
            onSpeaking={speak}
            order={
              recent.includes(p.id) ? recent.indexOf(p.id) - recent.length : 0
            }
            stream={p.stream}
            name={p.name}
            image={p.image}
            mic={p.mic}
            cam={p.cam}
            status={
              p.state === "connecting"
                ? "connecting…"
                : p.state === "failed"
                  ? "could not connect"
                  : undefined
            }
          />
        ))}
      </div>
      {/* The control bar sits at the bottom of the whole page, like in a meeting app. */}
      <div className="call-bar" role="toolbar" aria-label="Call controls">
        <button
          type="button"
          className={mic ? "bar-btn" : "bar-btn off"}
          onClick={() => toggle("audio")}
          disabled={!hasAudio}
          aria-label={mic ? "Mute" : "Unmute"}
          title={mic ? "Mute" : "Unmute"}
        >
          <Icon name={mic ? "mic" : "micOff"} />
        </button>
        <button
          type="button"
          className={cam ? "bar-btn" : "bar-btn off"}
          onClick={() => toggle("video")}
          disabled={!hasVideo}
          aria-label={cam ? "Camera off" : "Camera on"}
          title={cam ? "Camera off" : "Camera on"}
        >
          <Icon name={cam ? "video" : "videoOff"} />
        </button>
        {canShare && (
          <button
            type="button"
            className={sharing ? "bar-btn on" : "bar-btn"}
            onClick={share}
            aria-label={sharing ? "Stop sharing" : "Share screen"}
            title={sharing ? "Stop sharing" : "Share screen"}
          >
            <Icon name="screen" />
          </button>
        )}
        <a
          className="bar-btn leave"
          href="/dashboard"
          aria-label="Leave the call"
          title="Leave"
        >
          <Icon name="phoneOff" />
        </a>
      </div>
      {(peers.some((p) => p.state === "failed") || note) && (
        <p className="call-info muted small">
          {peers.some((p) => p.state === "failed")
            ? "A tile that says it could not connect means that network blocks direct calls: try another network, or ask them to."
            : ""}
          {note ? ` ${note}` : ""}
        </p>
      )}
    </div>
  );
}
