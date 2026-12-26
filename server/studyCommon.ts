// Small things the group-study files share (kept here so study.ts, rtc.ts and meetings.ts never import each other in a circle).
export class StudyError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Only a Google profile picture address is passed on to other people: https, a googleusercontent.com host, short.
export function safeImage(raw: unknown): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 400)
    return "";
  try {
    const u = new URL(raw);
    return u.protocol === "https:" &&
      /^[a-z0-9-]+(\.[a-z0-9-]+)*\.googleusercontent\.com$/.test(u.hostname) &&
      !u.username &&
      !u.password
      ? u.href
      : "";
  } catch {
    return "";
  }
}
