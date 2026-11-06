// Runs before the page paints. It only says which skeleton to show while the app loads
// (kept as a file, not inline, because the Content-Security-Policy allows only our own scripts).
(function () {
  var p = window.location.pathname;
  var page = p === "/dashboard" || p === "/dashboard/" ? "dashboard" : p === "/" ? "landing" : "other";
  document.documentElement.setAttribute("data-boot", page);
})();
