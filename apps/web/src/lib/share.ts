// Sharing a course the traditional way: a plain link anyone can open, plus the standard "share" links of the
// common apps. No script from any of those sites is loaded, so nothing is tracked and the security policy
// (CSP) does not change. Pure code, so it is unit tested.
import { SITE_NAME } from "../config/site";

const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

// The public address of a course page. Never contains the price (it depends on the visitor's country),
// the learner's name, or anything private. Returns null for an id that is not a real course slug.
export function courseShareUrl(
  origin: string,
  courseId: string,
): string | null {
  return SLUG.test(courseId)
    ? `${origin.replace(/\/+$/, "")}/courses/${courseId}`
    : null;
}

export type ShareLink = {
  id: "whatsapp" | "telegram" | "x" | "linkedin" | "facebook" | "email";
  name: string;
  href: string;
};

// Every value is URL-encoded, so a course title with &, #, quotes or a new line cannot break out of the link.
export function shareLinks(url: string, title: string): ShareLink[] {
  const text = `${title} on ${SITE_NAME}`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  return [
    {
      id: "whatsapp",
      name: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
    },
    {
      id: "telegram",
      name: "Telegram",
      href: `https://t.me/share/url?url=${u}&text=${t}`,
    },
    {
      id: "x",
      name: "X",
      href: `https://twitter.com/intent/tweet?url=${u}&text=${t}`,
    },
    {
      id: "linkedin",
      name: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    },
    {
      id: "facebook",
      name: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    },
    {
      id: "email",
      name: "Email",
      href: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
    },
  ];
}
