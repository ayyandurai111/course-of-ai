// Which grey outline to show while a page (or the login check) is loading. Pure, so it can be tested.
// `signedIn` must be the TRUTH once the server has answered (the saved hint is only a guess before that):
// using the stale hint after the answer showed the login outline to a learner who was already signed in.
export type BootKind =
  | "consent"
  | "login"
  | "dashboard"
  | "visual"
  | "study"
  | "admin"
  | "checkout"
  | "purchases"
  | "result"
  | "landing";

export function bootKind(
  path: string,
  signedIn: boolean,
  adminHint: boolean,
  shopPage?: string,
): BootKind {
  if (path.startsWith("/oauth/consent")) return "consent";
  if (path === "/login" || path === "/login/")
    return signedIn ? "dashboard" : "login";
  if (path.startsWith("/learn/")) return signedIn ? "visual" : "login";
  if (path === "/study" || path === "/study/")
    return signedIn ? "study" : "login";
  if (path.startsWith("/admin")) return adminHint ? "admin" : "dashboard";
  if (path === "/dashboard" || path === "/dashboard/")
    return signedIn ? "dashboard" : "login";
  if (shopPage === "checkout") return "checkout";
  if (shopPage === "purchases") return "purchases";
  if (shopPage === "success") return "result";
  if (signedIn) return "dashboard";
  return "landing";
}
