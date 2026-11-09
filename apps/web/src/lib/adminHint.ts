// A tiny "was this person an admin last time?" memory, used ONLY to pick which grey loading outline to show
// while we check. It never grants access: the server still refuses admin data to everyone else.
const KEY = "admin-hint";

export function readAdminHint(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false; // storage blocked: assume not admin (the neutral outline)
  }
}

export function saveAdminHint(isAdmin: boolean): void {
  try {
    localStorage.setItem(KEY, isAdmin ? "1" : "0");
  } catch {
    /* storage blocked: the hint is optional */
  }
}

export function clearAdminHint(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

// "Was this browser signed in last time?" Used ONLY to pick the right loading outline on reload
// (dashboard outline for a returning learner instead of the public landing outline). It grants nothing.
const SIGNED_KEY = "signed-in-hint";

export function readSignedInHint(): boolean {
  try {
    return localStorage.getItem(SIGNED_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveSignedInHint(signedIn: boolean): void {
  try {
    if (signedIn) localStorage.setItem(SIGNED_KEY, "1");
    else localStorage.removeItem(SIGNED_KEY);
  } catch {
    /* ignore */
  }
}
