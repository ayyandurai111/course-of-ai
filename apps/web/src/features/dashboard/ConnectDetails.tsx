import { useState } from "react";
import Icon from "../../components/Icon";
import { connectDetails } from "./connectSnippets";

function CopyValue({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* the value is shown, so the person can type or select it by hand */
    }
  }
  return (
    <button
      type="button"
      className="small-btn"
      onClick={copy}
      aria-label={`Copy ${text}`}
    >
      <Icon name={copied ? "check" : "copy"} />
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

// For apps that show a form ("Add MCP server": name, URL, type, auth) instead of taking a pasted command,
// and a short, honest note on how the OAuth sign-in keeps the account safe.
export default function ConnectDetails({
  origin,
  mcpUrl,
}: {
  origin: string;
  mcpUrl: string;
}) {
  const rows = connectDetails(origin, mcpUrl);
  return (
    <>
      <h3 className="connect-sub">If your app asks for the details</h3>
      <p className="muted small">
        Some apps show a form instead of taking a pasted command. Fill it in
        like this.
      </p>
      <dl className="connect-details">
        {rows.map((r) => (
          <div key={r.label} className="connect-row">
            <dt>{r.label}</dt>
            <dd>
              <span className="connect-value">{r.value}</span>
              {r.copy && <CopyValue text={r.copy} />}
              {r.note && <span className="muted small">{r.note}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <h3 className="connect-sub">How the sign-in keeps you safe</h3>
      <ul className="connect-safe">
        <li>
          <strong>No password or key is shared.</strong> You sign in on our
          website, in your browser. The app never sees your Google login.
        </li>
        <li>
          <strong>You decide.</strong> The app only connects after you click{" "}
          <em>Allow</em>. The Allow page shows the address the app returns to,
          so you can check it.
        </li>
        <li>
          <strong>It can only do one thing.</strong> The app gets a signed token
          that opens these course tools, for your account only. It cannot open
          your account settings or buy anything.
        </li>
        <li>
          <strong>Your courses stay yours.</strong> A course you do not have, or
          whose time has ended, stays closed in the app too. Tokens expire on
          their own.
        </li>
      </ul>
    </>
  );
}
