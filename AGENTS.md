# NewTube

MV3 browser extension that customizes YouTube (also published as "StyleShift"). TypeScript + Svelte 5, built with esbuild via bun scripts in `utils/`. Build and test usage: `CONTRIBUTING.md`. Browser-test usage: `.agents/skills/browser-check/SKILL.md`.

## Rules

- Solo-developer project: never write "we/our/us" in docs, comments, commits or UI copy. Use "I" (author) and "you" (user).
- Bun only (no npm/yarn). Before done: `bun run check`, `bun test`, `bun run build:prod` (what CI runs).
- Test files mirror `src/` under `tests/` and start with `// @ts-nocheck`.
- **Test mocks:** `mock.module` in one test file affects others; mock every export of the module, or unrelated tests fail with `Export named ... not found`.
- TypeScript stays pinned to 6.0.3 (template generation uses its compiler API; Svelte Check and typescript-eslint lack TS 7 support).
- Log via `@shared/logger` (`logger.info(category, ...)`), never `console`.
- `svelte-check` fails on unused CSS selectors; ESLint enforces camelCase.
- PRs target `dev` (release steps: `CONTRIBUTING.md`).
- Check every UI change on both Chromium and Firefox. Looking into something without changing it: Chromium only.
- After any browser check, run `bun run browser logs --errors`; a logged error fails the check, whatever the screenshot shows.

## Easy to get wrong

- **YouTube rolls out UI changes per user** (A/B experiments in `ytcfg.get('EXPERIMENT_FLAGS')`), so users see different markup for the same page. Selectors must cover the old and new markup, not just what your test browser shows. When a user reports something you can't reproduce, compare their flags first.

- **Branding:** write `StyleShift` / `styleshift` / `STYLESHIFT` in `src/`; the build swaps them from `extension.config.json`. Never hardcode "NewTube" in `src/`. Built CSS classes become `newtube-*`.
- **Versions:** `extension.config.json` is the source of truth; the build overwrites `manifest.json` version and store host permissions.
- **Firefox:** the build rewrites `-webkit-*` → `-moz-*` and the MV3 service worker → `background.scripts`. Write webkit-style CSS.
- **Aliases:** source aliases go in `tsconfig.json` `paths`. `utils/shared/aliases.ts` is a smaller, intentionally different set for bundles outside tsconfig (background, temp entries).
- **Persisted settings:** setting `id`s are stored by users and themes; never rename one. Retired or moved ids go through `src/settings/migrations.ts`. Legacy fields `Selector`, `Highlight_color`, `setup_` are rejected (`persistedSettings.ts`); don't reintroduce them.
- **Tutorial:** steps are data-driven; gate on step fields (`spotlight: false`, `hasSpotlight()`), never on hardcoded step ids.
- **Layout:** Svelte views go in a `views/` subfolder; logic stays at the area root. Color tokens in `src/styles/variables.scss`. `out/` is build output; don't edit.
- **Docs:** agent material goes in `.agents/`. `*.md` is gitignored except README, CONTRIBUTING, AGENTS, `.agents/**`; add a `!` exception for any other doc.
