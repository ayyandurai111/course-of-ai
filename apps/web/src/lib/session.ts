// The one copy of "who is signed in", shared by every page. The login is an HttpOnly cookie that only the server
// can read, so this asks GET /api/session.
import { useSyncExternalStore } from "react";

export type Session = {
  session: { id: string };
  user: {
    id: string;
    email: string;
    emailVerified: boolean;
    name: string | null;
    image: string | null;
  };
};

type State = { data: Session | null; isPending: boolean };

let state: State = { data: null, isPending: true };
let latest = 0;
let started = false;
const listeners = new Set<() => void>();

function publish(next: State) {
  state = next;
  listeners.forEach((f) => f());
}

export async function refreshSession(): Promise<void> {
  const mine = ++latest;
  try {
    const res = await fetch("/api/session", {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return;
    const data = (await res.json()) as Session | null;
    // A newer question (or a sign-out) has happened since: this answer is out of date.
    if (mine === latest) publish({ data, isPending: false });
  } catch {
    // No answer is not "signed out": keep what we know. Before the first answer, App.tsx offers Retry.
  }
}

export function clearSession(): void {
  latest++;
  publish({ data: null, isPending: false });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void refreshSession();
    // Signing out in another tab (or from another device) shows up when this tab is looked at again.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void refreshSession();
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

export const useSession = () => useSyncExternalStore(subscribe, () => state);
