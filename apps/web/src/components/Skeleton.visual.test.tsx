import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { VisualPageSkeleton } from "./Skeleton";
import appSource from "../App.tsx?raw";
import visualCss from "../features/visual/visual.css?raw";
import sketchSource from "../features/visual/sketch.ts?raw";

// No browser here: stand in for the two things the outline reads.
const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  const g = globalThis as Record<string, unknown>;
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  g.window = { innerWidth: 1280 };
});
afterEach(() => {
  const g = globalThis as Record<string, unknown>;
  delete g.localStorage;
  delete g.window;
});

describe("VisualPageSkeleton matches the real /learn page", () => {
  it("shows the lesson list column when the learner left it open", () => {
    store.set("visual-nav", "open");
    const html = renderToStaticMarkup(<VisualPageSkeleton />);
    expect(html).toContain('class="layout"');
    expect(html).not.toContain("nav-off");
    expect(html).not.toMatch(/<nav[^>]*\shidden(=|>|\s)/);
  });
  it("hides it (one column) when the learner closed it, so nothing jumps", () => {
    store.set("visual-nav", "closed");
    const html = renderToStaticMarkup(<VisualPageSkeleton />);
    expect(html).toContain("layout nav-off");
    expect(html).toMatch(/<nav[^>]*\shidden(=|>|\s)/);
    expect(html).not.toContain('class="scrim"');
  });
  it("follows the screen width when nothing is saved", () => {
    (globalThis as { window: { innerWidth: number } }).window.innerWidth = 390;
    expect(renderToStaticMarkup(<VisualPageSkeleton />)).toContain(
      "layout nav-off",
    );
    (globalThis as { window: { innerWidth: number } }).window.innerWidth = 1280;
    expect(renderToStaticMarkup(<VisualPageSkeleton />)).not.toContain(
      "nav-off",
    );
  });
  it("announces loading only once", () => {
    const html = renderToStaticMarkup(<VisualPageSkeleton />);
    expect(html.match(/role="status"/g)?.length).toBe(1);
  });
});

describe("App uses the server's answer for the loading outline", () => {
  it("the Suspense fallback does not rely on the stale saved hint once ready", () => {
    expect(appSource).toMatch(
      /ready \? Boolean\(session\) : readSignedInHint\(\)/,
    );
  });
});

describe("the grey loading bars look the same on the visual page", () => {
  it('visual.css does not restyle the skeleton class "sk"', () => {
    // Any `.sk` selector (but not .sk-stack, .sk-round...) in this file would repaint the loading bars.
    expect(visualCss).not.toMatch(/\.sk(?![-\w])/);
  });
  it('the sticky-note sketch uses its own class, not "sk"', () => {
    expect(sketchSource).toContain("`sketch sketch-${this.T}`");
  });
});
