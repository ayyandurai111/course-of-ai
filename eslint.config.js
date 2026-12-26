import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "build/**",
      "node_modules/**",
      "courses/**",
      "_handoff/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // The website: browser code with React hooks rules.
    files: ["apps/web/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    // Node scripts and config files.
    files: ["scripts/**/*.mjs", "*.config.js"],
    languageOptions: { globals: globals.node },
  },
  {
    // Plain browser script that runs before the app (see index.html).
    files: ["apps/web/public/*.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    // Tests run in Node, but some code inside them runs in the browser (page.evaluate, the browser shim).
    files: ["tests/**/*.mjs"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // Stub typings describe loosely-typed third-party APIs (untyped database rows), so `any` is intentional here.
    files: ["types/**/*.d.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
);
