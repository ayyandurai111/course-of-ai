// The leader's selected text, shown to everybody else. It travels as the words and which occurrence of them it is,
// because another screen's page is not built node for node like the leader's.
import { useEffect } from "react";

export type Mark = { text: string; nth: number };
const MAX_CHARS = 300;
const NAME = "leader-mark"; // styled by ::highlight(leader-mark) in pages.css

/** What is selected inside `box`, or null (nothing, a single letter, or a selection that leaves the box). */
export function readMark(box: HTMLElement): Mark | null {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0);
  if (!box.contains(range.commonAncestorContainer)) return null;
  const raw = range.toString();
  const text = raw.trim().slice(0, MAX_CHARS);
  if (text.length < 2) return null;
  const lead = document.createRange();
  lead.selectNodeContents(box);
  lead.setEnd(range.startContainer, range.startOffset);
  const start = lead.toString().length + raw.length - raw.trimStart().length;
  const all = box.textContent ?? "";
  let nth = 0;
  for (let i = all.indexOf(text); i !== -1 && i < start; nth++)
    i = all.indexOf(text, i + 1);
  return { text, nth };
}

/** What another browser sent, only if it has the right shape. */
export function cleanMark(v: unknown): Mark | null {
  const m = v as Partial<Mark> | null;
  return m &&
    typeof m.text === "string" &&
    m.text.length >= 2 &&
    m.text.length <= MAX_CHARS &&
    Number.isInteger(m.nth) &&
    m.nth! >= 0
    ? { text: m.text, nth: m.nth! }
    : null;
}

function findRange(box: HTMLElement, { text, nth }: Mark): Range | null {
  const all = box.textContent ?? "";
  let at = all.indexOf(text);
  const first = at;
  for (let k = 0; k < nth && at !== -1; k++) at = all.indexOf(text, at + 1);
  if (at === -1) at = first;
  if (at === -1) return null;
  const range = document.createRange();
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  let seen = 0;
  let started = false;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const len = n.textContent!.length;
    if (!started && at < seen + len) {
      range.setStart(n, at - seen);
      started = true;
    }
    if (started && at + text.length <= seen + len) {
      range.setEnd(n, at + text.length - seen);
      return range;
    }
    seen += len;
  }
  return null;
}

/** Highlights the mark inside `box` (without touching the page's nodes) and scrolls to it if it is off screen. */
export function useShowMark(
  box: React.RefObject<HTMLElement>,
  mark: Mark | null,
) {
  useEffect(() => {
    const el = box.current;
    // Older browsers have no highlight support: they simply see no mark.
    if (!el || !mark || typeof Highlight === "undefined") return;
    let scrolled = false;
    const paint = () => {
      const range = findRange(el, mark);
      if (!range) return void CSS.highlights.delete(NAME);
      CSS.highlights.set(NAME, new Highlight(range));
      if (scrolled) return;
      scrolled = true;
      const r = range.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight - 90)
        window.scrollBy({
          top: r.top - window.innerHeight / 3,
          behavior: "smooth",
        });
    };
    paint();
    // The lesson may still be loading or changing step: paint again when its content changes.
    const watch = new MutationObserver(paint);
    watch.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => {
      watch.disconnect();
      CSS.highlights.delete(NAME);
    };
  }, [box, mark]);
}
