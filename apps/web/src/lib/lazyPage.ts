import { lazy, type ComponentType } from "react";

// Like React.lazy, but safe on a flaky network and right after a new deploy. A page file can fail to download
// (bad signal), or no longer exist (the site was redeployed while this tab was open, and file names changed).
// Plain lazy() would then show a blank screen. Here: try again once, then reload the page ONCE (at most once a
// minute, so it can never loop) to pick up the new files.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyPage<T extends ComponentType<any>>(
  load: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      return await load();
    } catch {
      await new Promise((r) => setTimeout(r, 600));
      try {
        return await load();
      } catch (e) {
        const KEY = "page-chunk-reload";
        try {
          const last = Number(sessionStorage.getItem(KEY) ?? 0);
          if (Date.now() - last > 60_000) {
            sessionStorage.setItem(KEY, String(Date.now()));
            window.location.reload();
            return await new Promise<never>(() => undefined); // wait for the reload
          }
        } catch {
          /* storage blocked: fall through and report the error */
        }
        throw e;
      }
    }
  });
}
