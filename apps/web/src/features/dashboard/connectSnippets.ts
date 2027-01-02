import { mcpName } from "../../config/site";

// What a learner pastes into their AI app, for each supported app.
// There is no key: the app opens a sign-in window the first time it connects (OAuth).
export type Tab =
  "claude-code" | "copilot" | "codex" | "cursor" | "antigravity";

export function connectText(tab: Tab, mcpUrl: string): string {
  const name = mcpName(mcpUrl);
  switch (tab) {
    case "claude-code":
      return `claude mcp add --transport http ${name} ${mcpUrl}`;
    case "copilot":
      // VS Code (GitHub Copilot) reads .vscode/mcp.json
      return JSON.stringify(
        { servers: { [name]: { type: "http", url: mcpUrl } } },
        null,
        2,
      );
    case "codex":
      // OpenAI Codex reads ~/.codex/config.toml
      return `[mcp_servers.${name}]\nurl = "${mcpUrl}"`;
    case "cursor":
      return JSON.stringify(
        { mcpServers: { [name]: { url: mcpUrl } } },
        null,
        2,
      );
    case "antigravity":
      // Google Antigravity uses "serverUrl" for remote servers
      return JSON.stringify(
        { mcpServers: { [name]: { serverUrl: mcpUrl } } },
        null,
        2,
      );
  }
}

// The fields some AI apps ask for when you add a server by hand (a form instead of a pasted command).
// `copy` is the value to paste; `value` is what is shown; fields with no `copy` are "leave this empty".
export type DetailRow = {
  label: string;
  value: string;
  copy?: string;
  note?: string;
};

export function connectDetails(_origin: string, mcpUrl: string): DetailRow[] {
  return [
    { label: "Name", value: mcpName(mcpUrl), copy: mcpName(mcpUrl) },
    { label: "Server URL", value: mcpUrl, copy: mcpUrl },
    {
      label: "Transport",
      value: "Streamable HTTP",
      note: "Some apps call it “HTTP”, “HTTP stream” or “streamable-http”. Do not pick SSE or stdio.",
    },
    {
      label: "Authentication",
      value: "OAuth",
      note: "Your app opens a browser window and you sign in there.",
    },
  ];
}
