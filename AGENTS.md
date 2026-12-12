# NewTube

MV3 browser extension that customizes YouTube (also published as "StyleShift"). TypeScript + Svelte 5, built with esbuild via bun scripts in `utils/`. Build, test and browser-test usage: `CONTRIBUTING.md`.

## Rules

- Solo-developer project: never write "we/our/us" in docs, comments, commits or UI copy. Use "I" (author) and "you" (user).
- Bun only (no npm/yarn). Before done: `bun run check`, `bun test`, `bun run build` (what CI runs).
- Test files mirror `src/` under `tests/` and start with `// @ts-nocheck`.
- TypeScript stays pinned to 6.0.3 (template generation uses its compiler API; Svelte Check and typescript-eslint lack TS 7 support).
- Log via `@shared/logger` (`logger.info(category, ...)`), never `console`.
- `svelte-check` fails on unused CSS selectors; ESLint enforces camelCase.
- PRs target `dev`. Release = `dev` → `main` PR + tag `v<version>`; the tag builds the GitHub release, then `build-store` uploads to the stores (also runnable by hand).

## Easy to get wrong

- **YouTube rolls out UI changes per user** (A/B experiments in `ytcfg.get('EXPERIMENT_FLAGS')`), so users see different markup for the same page. Selectors must cover the old and new markup, not just what your test browser shows. When a user reports something you can't reproduce, compare their flags first.

- **Branding:** write `StyleShift` / `styleshift` / `STYLESHIFT` in `src/`; the build swaps them from `extension.config.json`. Never hardcode "NewTube" in `src/`. Built CSS classes become `newtube-*`.
- **Versions:** `extension.config.json` is the source of truth; the build overwrites `manifest.json` version and store host permissions.
- **Firefox:** the build rewrites `-webkit-*` → `-moz-*` and the MV3 service worker → `background.scripts`. Write webkit-style CSS.
- **Aliases:** source aliases go in `tsconfig.json` `paths`. `utils/shared/aliases.ts` is a smaller, intentionally different set for bundles outside tsconfig (background, temp entries).
- **Persisted settings:** setting `id`s are stored by users and themes; never rename one. Retired or moved ids go through `src/settings/migrations.ts`. Legacy fields `Selector`, `Highlight_color`, `setup_` are rejected (`persistedSettings.ts`); don't reintroduce them.
- **Tutorial:** steps are data-driven; gate on step fields (`spotlight: false`, `hasSpotlight()`), never on hardcoded step ids.
- **Layout:** Svelte views go in a `views/` subfolder; logic stays at the area root. Color tokens in `src/styles/variables.scss`. `out/` is build output; don't edit.
- **Docs:** Human docs are `README.md` and `CONTRIBUTING.md`; other agent material (skills, notes) lives in `.agents/`; this file stays at the root, where tools read it. `*.md` is gitignored except README, CONTRIBUTING, AGENTS, `.agents/**`; add a `!` exception for any other doc.

## Store API (verified; check the real backend before store code)

- Profiles: `GET {store_api}/users/profile?userId={id}` → `{ user: { id, name, avatarUrl }, themes }`. There is no `GET /users/:id`.
- Use `name` (not `displayName`) and nullable `avatarUrl`; fall back to `@${id.slice(0, 8)}` and an initial-letter avatar.
- Profile page: `{store_origin}/profile?userId={id}` (origin from `store_origin[0]`, else from `store_url`).
- Theme payloads carry flat `ownerId` only; fetch the owner's profile separately.
