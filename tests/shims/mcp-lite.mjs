// Stand-in for mcp-lite: JSON-RPC over HTTP POST with initialize, tools/list, tools/call.
export class McpServer {
  constructor(opts) {
    this.opts = opts;
    this.tools = new Map();
    // Like the real mcp-lite: the JSON-RPC methods live in a table the server code may wrap.
    this.methods = {
      initialize: async () => ({
        protocolVersion: "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: opts.name, version: opts.version },
      }),
      "tools/list": async () => ({
        tools: [...this.tools].map(([name, t]) => ({
          name,
          description: t.description,
          inputSchema: this.opts.schemaAdapter(t.inputSchema),
        })),
      }),
    };
  }
  tool(name, def) {
    this.tools.set(name, def);
  }
}
export class StreamableHttpTransport {
  bind(server) {
    return async (req) => {
      const reply = (id, result, error) =>
        new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id,
            ...(error ? { error } : { result }),
          }),
          {
            headers: { "Content-Type": "application/json" },
          },
        );
      if (req.method !== "POST")
        return new Response("Method Not Allowed", { status: 405 });
      const msg = await req.json();
      if (msg.method === "initialize")
        return reply(msg.id, await server.methods.initialize(msg.params, {}));
      if (msg.method === "tools/list")
        return reply(
          msg.id,
          await server.methods["tools/list"](msg.params, {}),
        );
      if (msg.method === "tools/call") {
        const t = server.tools.get(msg.params.name);
        if (!t)
          return reply(msg.id, null, {
            code: -32602,
            message: `Unknown tool: ${msg.params.name}`,
          });
        let args;
        try {
          args = t.inputSchema.parse(msg.params.arguments ?? {});
        } catch (e) {
          return reply(msg.id, null, {
            code: -32602,
            message: `Invalid arguments: ${e.message}`,
          });
        }
        try {
          return reply(msg.id, await t.handler(args));
        } catch (e) {
          return reply(msg.id, {
            content: [{ type: "text", text: `Tool error: ${e.message}` }],
            isError: true,
          });
        }
      }
      return reply(msg.id, null, { code: -32601, message: "Method not found" });
    };
  }
}
