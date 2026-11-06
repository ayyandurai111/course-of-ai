import { useEffect, useRef, useState } from "react";
import type { Session } from "../../lib/auth";

// Reads the Google profile that was saved on the learner after "Continue with Google".
export function googleProfile(user: Session["user"]): {
  name: string;
  email: string;
  picture: string | null;
} {
  const text = (v: unknown) =>
    typeof v === "string" && v.trim() ? v.trim() : null;
  const email = user.email ?? "";
  const name = text(user.name) ?? email.split("@")[0] ?? "Learner";
  // Only a plain https picture is ever put in an <img>.
  const raw = text(user.image);
  const picture = raw && raw.startsWith("https://") ? raw : null;
  return { name, email, picture };
}

// The header shows only the Google profile picture. Click it to see the name, the email and Sign out.
export default function ProfileBadge({
  user,
  onSignOut,
}: {
  user: Session["user"];
  onSignOut: () => void;
}) {
  const { name, email, picture } = googleProfile(user);
  const [broken, setBroken] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const initial = (name[0] ?? "?").toUpperCase();

  // Close the menu when you click somewhere else or press Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span className="profile" ref={box}>
      <button
        type="button"
        className="avatar-btn"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {picture && !broken ? (
          <img
            className="avatar"
            src={picture}
            alt=""
            width={32}
            height={32}
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
          />
        ) : (
          <span className="avatar avatar-fallback" aria-hidden="true">
            {initial}
          </span>
        )}
      </button>
      {open && (
        <div className="profile-menu" role="menu">
          <div className="profile-menu-who">
            <span className="profile-name">{name}</span>
            {email && <span className="email">{email}</span>}
          </div>
          {/* On a phone the header has no room for these two links, so they live here instead (see .menu-nav in the CSS). */}
          <a role="menuitem" className="menu-item menu-nav" href="/dashboard">
            My courses
          </a>
          <a role="menuitem" className="menu-item menu-nav" href="/purchases">
            Purchases
          </a>
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={onSignOut}
          >
            Sign out
          </button>
        </div>
      )}
    </span>
  );
}
