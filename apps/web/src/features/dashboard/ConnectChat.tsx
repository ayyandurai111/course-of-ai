import { useState } from "react";
import BrandIcon from "../../components/BrandIcon";
import { CHAT_APPS } from "../../components/aiLogos";
import CopyBox from "../../components/CopyBox";
import { mcpName } from "../../config/site";
import { mcpUrlFor } from "../../lib/auth";
import { starterPrompt } from "../../lib/learnWith";
import type { ChatCategory } from "../../lib/learnWith";

type App = "chatgpt" | "claude";

// Connecting from an ordinary chat app, for the categories that have no code. Menu names are the apps' own and
// they change now and then, so check them when an app updates.
export default function ConnectChat({
  category,
}: {
  category: ChatCategory | "developer";
}) {
  const [app, setApp] = useState<App>("claude");
  const url = mcpUrlFor(category);
  return (
    <>
      <p>
        Recommended: Claude or ChatGPT. Add this address, sign in with this same
        account and click <strong>Allow</strong>.
      </p>
      <CopyBox text={url} />
      <div className="tabs app-tabs" role="tablist" aria-label="Your AI app">
        {CHAT_APPS.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={app === id}
            className={app === id ? "on" : ""}
            onClick={() => setApp(id)}
          >
            <span className="app-icons">
              <BrandIcon icon={icon} />
            </span>
            {label}
          </button>
        ))}
      </div>
      {app === "chatgpt" ? (
        <>
          <ol className="connect-steps">
            <li>
              Open ChatGPT in a web browser and turn on{" "}
              <strong>Developer mode</strong> in Settings.
            </li>
            <li>
              Open <strong>Settings → Plugins</strong> and press{" "}
              <strong>+</strong>.
            </li>
            <li>
              Name it <strong>{mcpName(url)}</strong>, paste the address, choose{" "}
              <strong>OAuth</strong> and save.
            </li>
            <li>
              Sign in, click <strong>Allow</strong>, then pick it in a new chat.
            </li>
          </ol>
          <p className="muted small">
            ChatGPT needs a paid plan to add your own connection, and some plans
            cannot save progress. If yours does not, use Claude.
          </p>
        </>
      ) : (
        <>
          <ol className="connect-steps">
            <li>
              Open <strong>Customize → Connectors</strong>.
            </li>
            <li>
              Press <strong>Add custom connector</strong>.
            </li>
            <li>
              Paste the address and press <strong>Add</strong>.
            </li>
            <li>
              Sign in and click <strong>Allow</strong>. In a new chat, press{" "}
              <strong>+</strong> and check it is on under Connectors.
            </li>
          </ol>
          <p className="muted small">
            A free Claude account can add one custom connector.
          </p>
        </>
      )}
      <h3 className="connect-sub">Then send this first message</h3>
      <CopyBox text={starterPrompt(category)} prose />
    </>
  );
}
