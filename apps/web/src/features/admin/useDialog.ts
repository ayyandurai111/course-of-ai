import { useEffect } from "react";
import type { RefObject } from "react";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Makes a box behave like a dialog: focus moves into it, Tab stays inside, Escape closes it,
// the page behind does not scroll, and focus goes back to where it was when it closes.
export function useDialog(
  ref: RefObject<HTMLElement>,
  onClose: () => void,
  focusFirst = true,
) {
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const before = document.activeElement as HTMLElement | null;
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () => [...box.querySelectorAll<HTMLElement>(FOCUSABLE)];
    (focusFirst ? (focusables()[0] ?? box) : box).focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab") {
        const list = focusables();
        if (list.length === 0) return e.preventDefault();
        const first = list[0];
        const last = list[list.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first || document.activeElement === box)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    box.addEventListener("keydown", onKey);
    return () => {
      box.removeEventListener("keydown", onKey);
      document.body.style.overflow = scroll;
      if (before && document.contains(before)) before.focus();
    };
    // The dialog sets itself up once, when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
