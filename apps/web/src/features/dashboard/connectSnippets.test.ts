import { describe, expect, it } from "vitest";
import { mcpName } from "../../config/site";
import { connectDetails, connectText } from "./connectSnippets";
import type { Tab } from "./connectSnippets";

const URL = "https://example.pages.dev/developer/mcp";
const MCP_NAME = mcpName(URL);
const TABS: Tab[] = [
  "claude-code",
  "copilot",
  "codex",
  "cursor",
  "antigravity",
];

describe("mcpName", () => {
  it("gives every category its own name", () => {
    const at = (path: string) => mcpName(`https://example.com${path}`);
    expect(at("/developer/mcp")).toBe("courseofai-ai-engineer");
    expect(at("/mcp")).toBe("courseofai-ai-engineer");
    expect(at("/professional/mcp")).toBe("courseofai-office-work");
    expect(at("/ml-dl-engineer/mcp")).toBe("courseofai-ml-dl");
  });
});

describe("connectText", () => {
  it("builds the Claude Code command with no key or header", () => {
    expect(connectText("claude-code", URL)).toBe(
      `claude mcp add --transport http ${MCP_NAME} ${URL}`,
    );
  });

  it("builds the GitHub Copilot (VS Code) config", () => {
    expect(JSON.parse(connectText("copilot", URL))).toEqual({
      servers: { [MCP_NAME]: { type: "http", url: URL } },
    });
  });

  it("builds the OpenAI Codex config.toml block", () => {
    expect(connectText("codex", URL)).toBe(
      `[mcp_servers.${MCP_NAME}]\nurl = "${URL}"`,
    );
  });

  it("builds the Cursor config", () => {
    expect(JSON.parse(connectText("cursor", URL))).toEqual({
      mcpServers: { [MCP_NAME]: { url: URL } },
    });
  });

  it("builds the Google Antigravity config with serverUrl", () => {
    expect(JSON.parse(connectText("antigravity", URL))).toEqual({
      mcpServers: { [MCP_NAME]: { serverUrl: URL } },
    });
  });

  it("never includes a key or an Authorization header", () => {
    for (const tab of TABS) {
      expect(connectText(tab, URL)).not.toMatch(/key|Authorization|Bearer/i);
    }
  });
});

describe("connectDetails", () => {
  const rows = connectDetails("https://example.pages.dev", URL);
  const get = (label: string) => rows.find((r) => r.label === label);

  it("names the transport and the sign-in type", () => {
    expect(get("Transport")?.value).toBe("Streamable HTTP");
    expect(get("Authentication")?.value).toBe("OAuth");
  });
  it("gives the name and address to paste", () => {
    expect(get("Name")?.copy).toBe(MCP_NAME);
    expect(get("Server URL")?.copy).toBe(URL);
  });
  it("only fields that hold a real value can be copied", () => {
    for (const r of rows) if (r.copy) expect(r.copy).toBe(r.value);
  });
});
