/// <reference types="vite/client" />

// Course id -> content hash of its thumbnail, filled in at build time (vite.config.ts).
declare const __THUMB_VERSIONS__: Record<string, string>;
