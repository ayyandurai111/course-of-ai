import { Fragment, useEffect, useRef, useState } from "react";
import type { CSSProperties, ElementType, ReactNode } from "react";

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// One-shot "has this scrolled into view yet?" for a single element.
// - Once shown it stays shown: scrolling back up never plays the animation in reverse.
// - Anything already scrolled past (fast scroll, jump link, page reload mid-page) counts as shown,
//   so nothing is ever left invisible.
// - Each element watches itself, so items that appear later (like the course list) work too.
// - With "reduce motion" on, or no IntersectionObserver, everything is simply shown.
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced() || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    let raf = 0;
    const cleanup = () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
    const show = () => {
      setShown(true);
      cleanup();
    };
    // Catches the cases the observer misses: an element the reader jumped clean past never
    // "enters" the screen, so it would stay hidden. Anything above the fold line counts as seen.
    const check = () => {
      raf = 0;
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) show();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (
          entries.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)
        )
          show();
      },
      { threshold: 0, rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    check();
    return cleanup;
  }, []);
  return [ref, shown] as const;
}

// Fades/slides its children in the first time they scroll into view. `delay` (ms) staggers siblings.
export function Reveal({
  as: Tag = "div",
  delay = 0,
  className = "",
  children,
}: {
  as?: ElementType;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const [ref, shown] = useInView<HTMLElement>();
  return (
    <Tag
      ref={ref}
      className={`reveal ${className}${shown ? " in" : ""}`}
      style={{ "--d": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

// A highlighter-pen sweep behind the key words, like selecting text with a mouse.
export function Mark({ children }: { children: ReactNode }) {
  const [ref, shown] = useInView<HTMLSpanElement>();
  return (
    <span ref={ref} className={`mark${shown ? " in" : ""}`}>
      {children}
    </span>
  );
}

// Big statement whose words light up one by one while the reader scrolls past it.
export function ScrollText({
  text,
  marks = [],
}: {
  text: string;
  marks?: string[];
}) {
  const root = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const spans = Array.from(el.querySelectorAll<HTMLElement>("span.w"));
    if (reduced()) {
      spans.forEach((s) => s.classList.add("on"));
      return;
    }
    let raf = 0;
    let litSoFar = 0; // words only ever light up: scrolling back up leaves them lit
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the text enters the bottom of the screen, 1 when it reaches 35% from the top.
      const p = Math.min(
        1,
        Math.max(0, (vh * 0.9 - r.top) / (vh * 0.55 + r.height)),
      );
      const lit = Math.round(p * spans.length);
      if (lit <= litSoFar) return;
      litSoFar = lit;
      spans.forEach((s, i) => s.classList.toggle("on", i < lit));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [text]);

  return (
    <p className="scrolltext" ref={root} aria-label={text}>
      {words.map((w, i) => (
        // The space sits outside the span, so a highlight covers the word only and never runs into the next one.
        <Fragment key={i}>
          <span
            aria-hidden="true"
            className={`w${marks.some((m) => w.toLowerCase().startsWith(m)) ? " key" : ""}`}
          >
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </p>
  );
}
