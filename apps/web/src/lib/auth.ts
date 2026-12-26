import { createAuthClient } from "better-auth/react";
import { refreshSession, clearSession } from "./session";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";

// Sign-in is our own Google OAuth (Better Auth), served by this same site at /api/auth.
// The session lives in a signed, HttpOnly cookie: this code never sees or stores a token.
// oauthProviderClient carries the "an AI app is asking to connect" request through sign-in to the Allow page.
export const authClient = createAuthClient({
  baseURL: window.location.origin,
  basePath: "/api/auth",
  plugins: [oauthProviderClient()],
});

// Who is signed in comes from our own /api/session (session.ts), not from Better Auth.
export { useSession, type Session } from "./session";

export async function signOut() {
  const { error } = await authClient.signOut();
  // Signed out: say so at once. Failed: ask the server what is true now.
  if (error) await refreshSession();
  else clearSession();
}

// The address learners paste into their AI app. Every course category has its own MCP server on the same site:
// /<category>/mcp (a Cloudflare Pages Function), and it shows only the courses of that category.
export const mcpUrlFor = (category: string) =>
  `${window.location.origin}/${category}/mcp`;
// Today there is one category, so the dashboard shows the Developer address.
export const MCP_URL = mcpUrlFor("developer");
