import { useEffect, useId, useRef, useState } from "react";
import { courseShareUrl } from "../lib/share";
import ShareButtons from "./ShareButtons";

// The share icon on a dashboard course card. Click: a small box with the social icons (WhatsApp, Telegram, X,
// LinkedIn, Facebook, email) and a copy-link icon. Closes with Escape, a click outside, or the icon again.
// It sits next to the card's link (not inside it): a button inside a link is not valid and would open the course.
export default function CardShareMenu({
  courseId,
  title,
}: {
  courseId: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const url = courseShareUrl(window.location.origin, courseId);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (box.current && !box.current.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!url) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url as string);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* nothing to do: the social icons still work */
    }
  }

  return (
    <div className="card-share" ref={box}>
      <button
        ref={button}
        type="button"
        className="card-share-btn"
        aria-label={`Share ${title}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path
            d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </button>
      {open && (
        <div
          className="card-share-panel"
          id={panelId}
          role="dialog"
          aria-label={`Share ${title}`}
        >
          <ShareButtons url={url} title={title}>
            <li>
              <button
                type="button"
                className="share-btn"
                onClick={copy}
                aria-label={copied ? "Link copied" : "Copy link"}
                title={copied ? "Copied" : "Copy link"}
              >
                {copied ? (
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </button>
            </li>
          </ShareButtons>
          <span className="sr-only" role="status">
            {copied ? "Link copied" : ""}
          </span>
        </div>
      )}
    </div>
  );
}
