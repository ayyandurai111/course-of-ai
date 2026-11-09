import { createAuthClient } from "better-auth/react";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";

// Sign-in is our own Google OAuth (Better Auth), served by this same site at /api/auth.
// The session lives in a signed, HttpOnly cookie: this code never sees or stores a token.
// oauthProviderClient carries the "an AI app is asking to connect" request through sign-in to the Allow page.
export const authClient = createAuthClient({
  baseURL: window.location.origin,
  basePath: "/api/auth",
  plugins: [oauthProviderClient()],
});

export type Session = NonNullable<ReturnType<typeof authClient.useSession>["data"]>;

// The address learners paste into their AI app: the same site, path /mcp (a Cloudflare Pages Function).
export const MCP_URL = `${window.location.origin}/mcp`;
