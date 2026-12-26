import { useEffect, useState } from "react";
import { authClient, useSession } from "../../lib/auth";
import { ConsentSkeleton } from "../../components/Skeleton";
import { safeRedirect } from "../../lib/safeUrl";
import Icon from "../../components/Icon";

type Details = {
  client: string;
  email: string;
  destination: string;
  onThisComputer: boolean;
};

// "claude.ai", "localhost:54321" or "cursor://" : where the browser goes after Allow. Unsafe addresses show as such.
function destinationOf(redirect: unknown): string {
  const safe = safeRedirect(redirect);
  if (!safe) return "an address we do not recognise";
  const url = new URL(safe);
  return url.host ? url.host : `${url.protocol}//`;
}

// An app on the learner's own computer (Claude Code, Cursor...) is sent back to localhost. Anything else is a website
// or a desktop-app address, and the learner should recognise it.
const isLocal = (redirect: unknown): boolean => {
  const safe = safeRedirect(redirect);
  if (!safe) return false;
  const host = new URL(safe).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
};

// The "Allow this app?" page. Our own OAuth server (/api/auth) sends the browser here, with a signed query, after an
// AI app (Claude, Cursor...) asks to connect and the learner is logged in. We show who is asking, the learner
// chooses, and the server answers with the address to send the browser on to.
export default function Consent() {
  const query = new URLSearchParams(window.location.search);
  const clientId = query.get("client_id");
  // Where the app will be sent back to. It is part of the query our server signed, so the app cannot change it
  // after this page opens, and the server refuses a consent whose query was altered.
  const redirectUri = query.get("redirect_uri");
  const { data: session } = useSession();
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState<string | null>(
    clientId && redirectUri ? null : "This link is missing its request ID.",
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!clientId || !redirectUri) return;
    // Any program can register itself as an OAuth app under any name, so the name alone proves nothing.
    // The address it will be sent back to is the part it cannot fake: show it, and refuse unsafe ones.
    if (!safeRedirect(redirectUri))
      return setError("This request is not safe to follow.");
    authClient
      .$fetch<{ client_name?: string; name?: string }>(
        "/oauth2/public-client",
        {
          method: "GET",
          query: { client_id: clientId },
        },
      )
      .then(({ data, error }) => {
        if (error || !data)
          return setError("This request has expired. Please try again.");
        setDetails({
          client: data.client_name ?? data.name ?? "An app",
          email: session?.user.email ?? "",
          destination: destinationOf(redirectUri),
          onThisComputer: isLocal(redirectUri),
        });
      });
  }, [clientId, redirectUri, session?.user.email]);

  // The server answers with the address to go on to, and the browser follows it.
  async function decide(accept: boolean) {
    setBusy(true);
    setError(null);
    const { error } = await authClient.$fetch("/oauth2/consent", {
      method: "POST",
      body: { accept },
    });
    if (error) {
      setBusy(false);
      setError(error.message ?? "Something went wrong. Please try again.");
    }
  }

  if (error)
    return (
      <main className="center">
        <p className="error">{error}</p>
      </main>
    );
  if (!details) return <ConsentSkeleton />;

  return (
    <main className="center">
      <section className="card auth consent">
        <h2>Allow {details.client}?</h2>
        <p>
          <strong>{details.client}</strong> wants to use your courses as{" "}
          <strong>{details.email}</strong>. It will be able to read the lessons
          of the courses you are enrolled in and save your progress.
        </p>
        <p>
          After you click Allow, your browser goes back to{" "}
          <strong>{details.destination}</strong>
          {details.onThisComputer ? " (an app on this computer)" : ""}.
        </p>
        <p className="muted small">
          The name above is chosen by the app itself, so it proves nothing. Only
          allow an app you just asked to connect yourself, and press Deny if you
          do not recognise {details.destination}.
        </p>
        <button
          className="primary"
          disabled={busy}
          onClick={() => decide(true)}
        >
          <Icon name="check" />
          Allow
        </button>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => decide(false)}
        >
          <Icon name="x" />
          Deny
        </button>
      </section>
    </main>
  );
}
