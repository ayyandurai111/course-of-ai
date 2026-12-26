import { useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  MessageSquare,
  Plug,
  Sigma,
  X,
} from "lucide-react";
import BrandIcon from "../../components/BrandIcon";
import { CHAT_APPS, CODING_APPS } from "../../components/aiLogos";
import { mcpUrlFor } from "../../lib/auth";
import { isChatCategory, starterPrompt } from "../../lib/learnWith";
import { connectText } from "../dashboard/connectSnippets";
import type { Tab } from "../dashboard/connectSnippets";
import { READY, readSetup } from "./setupProgress";
import type { Setup } from "./setupProgress";

// The banner under a visual lesson. It stays short; pressing an app's icon or the button opens a popup where the
// learner finishes the setup without leaving the lesson. Once set up, the popup offers one action, "start this lesson".
const BANNER = {
  developer: {
    name: "AI Engineer",
    Icon: Plug,
    kicker: "Learn it by building it",
    heading: "Now build this with your AI teacher",
    line: "Write the code together and run it on your computer.",
    flow: ["Connect", "Learn the lesson", "Run your code"],
  },
  professional: {
    name: "Founder",
    Icon: MessageSquare,
    kicker: "No code needed",
    heading: "Now practise this with your AI coach",
    line: "Use ChatGPT or Claude the way you already do.",
    flow: ["Connect", "Send the prompt", "Paste your work"],
  },
  "ml-dl-engineer": {
    name: "ML & DL Engineer",
    Icon: Sigma,
    kicker: "Step by step",
    heading: "Now work the maths with your AI teacher",
    line: "In ChatGPT or Claude, with an optional Colab example.",
    flow: ["Idea", "Maths", "Questions"],
  },
};

// Where each app takes the address. Menu names are the apps' own and change now and then.
const ADD: Record<string, { button: string; where: string }> = {
  "claude-code": { button: "Copy command", where: "Run it in your terminal" },
  copilot: { button: "Copy config", where: "Save as .vscode/mcp.json" },
  codex: { button: "Copy config", where: "Add to ~/.codex/config.toml" },
  cursor: { button: "Copy config", where: "Add to Cursor's mcp.json" },
  antigravity: { button: "Copy config", where: "Add to your MCP config" },
  chatgpt: {
    button: "Copy address",
    where: "Developer mode, then Settings → Plugins → +  (paid plan)",
  },
  claude: {
    button: "Copy address",
    where: "Customize → Connectors → Add custom connector",
  },
};

const OPEN: Record<string, string> = {
  chatgpt: "https://chatgpt.com/",
  claude: "https://claude.ai/new",
};

function CopyButton({
  text,
  label,
  main,
  onCopied,
}: {
  text: string;
  label: string;
  main?: boolean;
  onCopied?: () => void;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      setTimeout(() => setState("idle"), 1800);
    } catch {
      setState("failed"); // show the text, so it can be selected by hand
    }
    onCopied?.();
  }
  const Mark = state === "copied" ? Check : Copy;
  return (
    <>
      <button type="button" className={main ? "btn" : "ghost"} onClick={copy}>
        <Mark size={15} aria-hidden />
        <span aria-live="polite">{state === "copied" ? "Copied" : label}</span>
      </button>
      {state === "failed" && <code className="by-hand">{text}</code>}
    </>
  );
}

// The MCP address in plain view. Every category has its own, so the label says which one this is.
function Address({ name, url }: { name: string; url: string }) {
  return (
    <div className="ns-url">
      <span>{name} MCP URL</span>
      <code>{url}</code>
      <CopyButton text={url} label="Copy URL" />
    </div>
  );
}

function Step({
  n,
  done,
  title,
  hint,
  children,
}: {
  n: number;
  done: number;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  const state = done >= n ? "done" : done === n - 1 ? "now" : "later";
  return (
    <li
      className={`ns-${state}`}
      aria-current={state === "now" ? "step" : undefined}
    >
      <span className="ns-num">
        {state === "done" ? <Check size={12} aria-label="Done" /> : n}
      </span>
      <strong>{title}</strong>
      <small>{hint}</small>
      <div className="acts">{children}</div>
    </li>
  );
}

export default function NextStep({
  category,
  courseTitle,
}: {
  category: string;
  courseTitle?: string;
}) {
  const chat = isChatCategory(category) ? category : null;
  const kind = chat ?? "developer";
  const { name, Icon, kicker, heading, line, flow } = BANNER[kind];
  const dialog = useRef<HTMLDialogElement>(null);
  const apps = chat ? CHAT_APPS : CODING_APPS;
  const key = `coa.setup.${kind}`;
  const [setup, setSetup] = useState<Setup>(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      /* storage is blocked: start from the beginning */
    }
    return readSetup(
      raw,
      apps.map((a) => a.id),
    );
  });
  function save(next: Setup) {
    setSetup(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* not remembered next time, nothing else changes */
    }
  }

  const { tool, done } = setup;
  const app = apps.find((a) => a.id === tool) ?? apps[0];
  // from the lesson's own category, so one category never gets another's address
  const url = mcpUrlFor(category || "developer");
  const address = chat ? url : connectText(tool as Tab, url);
  const prompt = starterPrompt(kind, courseTitle);
  const open = OPEN[tool] && (
    <a className="ghost" href={OPEN[tool]} target="_blank" rel="noreferrer">
      Open {app.label} <ArrowUpRight size={14} aria-hidden />
    </a>
  );
  const guide = `/dashboard${chat ? `?for=${chat}` : ""}#connect`;

  const picker = (onPick?: () => void) => (
    <div role="group" aria-label="Choose your AI app" className="ns-apps">
      {apps.map(({ id, label, icon }) => (
        <button
          key={id}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={id === tool}
          onClick={() => {
            // another app has not been set up yet, so its steps start again
            if (id !== tool) save({ tool: id, done: 0 });
            onPick?.();
          }}
        >
          <BrandIcon icon={icon} size={19} />
        </button>
      ))}
    </div>
  );
  const show = () => dialog.current?.showModal();

  return (
    <aside className="next">
      <div className="ns-copy">
        <span className="kicker">
          <Icon size={12} aria-hidden /> {kicker}
        </span>
        <h2>{heading}</h2>
        <p>{line}</p>
        <ol className="flow">
          {flow.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
        <Address name={name} url={url} />
        <div className="recommended">
          <span>Recommended</span>
          {picker(show)}
        </div>
      </div>
      <button type="button" className="btn" onClick={show}>
        <Plug size={15} aria-hidden />
        {done >= READY ? "Start this lesson" : "Connect"}
      </button>

      <dialog
        ref={dialog}
        aria-label={`Set up ${app.label}`}
        // a press on the dimmed area around the popup closes it
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className="ns-panel">
          <div className="ns-head">
            <h3>
              {done >= READY ? "Start this lesson" : `Set up ${app.label}`}
            </h3>
            <button
              type="button"
              className="ns-close"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <X size={18} aria-hidden />
            </button>
          </div>
          {picker()}
          <Address name={name} url={url} />
          {done >= READY ? (
            <div className="ns-ready">
              <p>
                <Check size={15} aria-hidden /> {app.label} is set up. Send this
                lesson to your {chat === "professional" ? "coach" : "teacher"}.
              </p>
              <div className="acts">
                <CopyButton text={prompt} label="Copy lesson prompt" main />
                {open}
                <button
                  type="button"
                  className="ns-link"
                  onClick={() => save({ tool, done: 0 })}
                >
                  Set up again
                </button>
              </div>
            </div>
          ) : (
            <>
              <ol className="ns-steps">
                <Step
                  n={1}
                  done={done}
                  title={`Add to ${app.label}`}
                  hint={ADD[tool]!.where}
                >
                  <CopyButton
                    key={tool}
                    text={address}
                    label={ADD[tool]!.button}
                    main={done === 0}
                    onCopied={() => done < 1 && save({ tool, done: 1 })}
                  />
                  {open}
                </Step>
                <Step
                  n={2}
                  done={done}
                  title="Sign in and allow"
                  hint="Use this same account"
                >
                  <button
                    type="button"
                    className={done === 1 ? "btn" : "ghost"}
                    onClick={() => save({ tool, done: READY })}
                  >
                    I have allowed it
                  </button>
                </Step>
                <Step
                  n={3}
                  done={done}
                  title="Start this lesson"
                  hint="Send your first message"
                >
                  <CopyButton text={prompt} label="Copy prompt" />
                </Step>
              </ol>
              <a className="ns-guide" href={guide}>
                Need help? Open the full setup guide
              </a>
            </>
          )}
        </div>
      </dialog>
    </aside>
  );
}
