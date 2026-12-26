import type { ReactNode } from "react";
import { siFacebook, siTelegram, siWhatsapp, siX } from "simple-icons";
import type { SimpleIcon } from "simple-icons";
import { shareLinks } from "../lib/share";
import type { ShareLink } from "../lib/share";
import BrandIcon from "./BrandIcon";

// Social icons. WhatsApp, Telegram, X and Facebook come from simple-icons (the logos belong to their owners and
// are shown only to say "share here"). LinkedIn is not in that library, so it is a plain "in" badge, and
// email is an envelope.
const BRAND: Partial<Record<ShareLink["id"], SimpleIcon>> = {
  whatsapp: siWhatsapp,
  telegram: siTelegram,
  x: siX,
  facebook: siFacebook,
};

function Icon({ id }: { id: ShareLink["id"] }) {
  const brand = BRAND[id];
  if (brand)
    return (
      <BrandIcon
        icon={brand}
        size={22}
        color={id === "x" ? "currentColor" : undefined}
      />
    );
  if (id === "linkedin")
    return (
      <svg
        className="brand-icon"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        aria-hidden="true"
        focusable="false"
      >
        <rect width="24" height="24" rx="4" fill="#0A66C2" />
        <circle cx="7" cy="7.4" r="1.7" fill="#fff" />
        <rect x="5.6" y="10" width="2.8" height="8.4" fill="#fff" />
        <path
          d="M10.4 10h2.7v1.2c.4-.7 1.3-1.4 2.7-1.4 2.7 0 3.2 1.8 3.2 4.1v4.5h-2.8v-4c0-1 0-2.2-1.4-2.2s-1.6 1-1.6 2.1v4.1h-2.8z"
          fill="#fff"
        />
      </svg>
    );
  return (
    <svg
      className="brand-icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="3"
        y="5.5"
        width="18"
        height="13"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M4 7.5l8 6 8-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// The row of social icons (no names; the name is the tooltip and the screen-reader label). Each opens the app's own share page in a new tab, with nothing of ours attached.
export default function ShareButtons({
  url,
  title,
  children,
}: {
  url: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <ul className="share-links">
      {shareLinks(url, title).map((l) => (
        <li key={l.id}>
          <a
            className="share-btn"
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share on ${l.name}`}
            title={l.name}
          >
            <Icon id={l.id} />
          </a>
        </li>
      ))}
      {children}
    </ul>
  );
}
