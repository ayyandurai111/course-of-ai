import { useEffect, useRef, useState } from "react";
import type { Session } from "../lib/auth";
import ProfileBadge from "../features/auth/ProfileBadge";
import { SITE_NAME } from "../config/site";

type NavLink = { label: string; href: string; on: boolean };

// One header for every page. The five links are the same everywhere; only where they lead changes when a learner
// is signed in (the landing page is for visitors, so a signed-in learner is sent to the matching dashboard tab).
function links(signedIn: boolean, path: string, hash: string): NavLink[] {
  const dash = path === "/dashboard";
  return [
    {
      label: "Home",
      href: signedIn ? "/dashboard#home" : "/",
      on: signedIn
        ? dash && hash !== "#all" && hash !== "#connect"
        : path === "/",
    },
    {
      label: "Courses",
      href: signedIn ? "/dashboard#all" : "/#courses",
      on: signedIn && dash && hash === "#all",
    },
    { label: "Pricing", href: "/pricing", on: path === "/pricing" },
    {
      label: "How it works",
      href: signedIn ? "/dashboard#connect" : "/#how",
      on: signedIn && dash && hash === "#connect",
    },
    {
      label: "Questions",
      href: signedIn ? "/faq" : "/#faq",
      on: path === "/faq",
    },
    { label: "Contact", href: "/contact", on: path === "/contact" },
  ];
}

export default function SiteHeader({
  session,
  onSignOut,
}: {
  session: Session | null | undefined;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement>(null);
  const { pathname, hash } = window.location;
  const nav = links(Boolean(session), pathname, hash);
  // Wide screens, signed in: the header shows Home, Courses, Purchases and Contact. The phone menu (inside the
  // profile picture) keeps the full list from `nav`.
  const wide: NavLink[] = session
    ? [
        ...nav.filter(
          (l) =>
            l.label === "Home" ||
            l.label === "Courses" ||
            l.label === "Pricing",
        ),
        {
          label: "Purchases",
          href: "/purchases",
          on: pathname === "/purchases",
        },
        ...nav.filter((l) => l.label === "Contact"),
      ]
    : nav;

  // The phone menu closes when you tap outside it, press Escape, or the screen grows.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      const outside = box.current && !box.current.contains(t);
      // Tapping the profile picture opens the account menu, so the phone menu closes first.
      if (outside || t.closest?.(".profile")) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 760) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <header className="topbar" ref={box}>
      <a className="brand" href={session ? "/dashboard" : "/"}>
        <img
          className="logo"
          src="/logo-header.png"
          alt=""
          width="40"
          height="40"
          decoding="async"
        />
        {SITE_NAME}
      </a>

      <nav className="topnav" aria-label="Main">
        {wide.map((l) => (
          <a
            key={l.label}
            href={l.href}
            aria-current={l.on ? "page" : undefined}
          >
            {l.label}
          </a>
        ))}
      </nav>

      <div className="topside">
        {session ? (
          <>
            <ProfileBadge
              user={session.user}
              onSignOut={onSignOut}
              links={nav}
            />
          </>
        ) : (
          <>
            <a className="side-link" href="/login">
              Login
            </a>
            <a className="join" href="/login">
              Join us
            </a>
          </>
        )}
        {!session && (
          <button
            type="button"
            className="menu-btn"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              aria-hidden="true"
              focusable="false"
            >
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        )}
      </div>

      {open && !session && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Menu">
          {nav.map((l) => (
            <a
              key={l.label}
              href={l.href}
              aria-current={l.on ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </a>
          ))}
          <div className="mobile-actions">
            <>
              <a
                className="secondary"
                href="/login"
                onClick={() => setOpen(false)}
              >
                Login
              </a>
              <a className="join" href="/login" onClick={() => setOpen(false)}>
                Join us
              </a>
            </>
          </div>
        </nav>
      )}
    </header>
  );
}
