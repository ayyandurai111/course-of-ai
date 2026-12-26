// Whether the lesson list on /learn starts open. The real page and its grey outline must agree, or the outline
// shows a list column that then disappears (or the other way round) when the page arrives.
export function readNavOpen(embedded = false): boolean {
  try {
    const v = localStorage.getItem("visual-nav");
    if (!embedded && (v === "open" || v === "closed")) return v === "open";
  } catch {
    /* private mode: fall through to the default */
  }
  return !embedded && window.innerWidth >= 900;
}

export function saveNavOpen(open: boolean): void {
  try {
    localStorage.setItem("visual-nav", open ? "open" : "closed");
  } catch {
    /* the toggle still works without storage */
  }
}
