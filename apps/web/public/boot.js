// Runs before the page paints. It only says which skeleton to show while the app loads
// (kept as a file, not inline, because the Content-Security-Policy allows only our own scripts).
// It mirrors bootSkeleton() in src/App.tsx: a returning learner gets the dashboard outline, a visitor gets the
// outline of the page they asked for (landing or login).
(function () {
  var p = window.location.pathname;
  var signedIn = false;
  try {
    signedIn = window.localStorage.getItem("signed-in-hint") === "1";
  } catch {
    /* storage blocked: treat as signed out */
  }
  var page = "other";
  if (p === "/login" || p === "/login/")
    page = signedIn ? "dashboard" : "login";
  else if (p === "/dashboard" || p === "/dashboard/")
    page = signedIn ? "dashboard" : "login";
  else if (p === "/") page = signedIn ? "dashboard" : "landing";
  // The dashboard has one outline per section, named by the address (#study, #connect...).
  var section = window.location.hash.slice(1);
  if (page === "dashboard" && /^(study|connect|account)$/.test(section))
    page = section;
  document.documentElement.setAttribute("data-boot", page);
})();
