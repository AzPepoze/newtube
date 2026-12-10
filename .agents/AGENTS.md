# NewTube

Manifest V3 browser extension that customizes YouTube (also published as "StyleShift"). TypeScript + Svelte 5, bundled with esbuild through bun scripts in `utils/`. No test runner config; tests use `bun:test`.

## Writing voice

- This is a solo-developer project. Never write "we", "our" or "us" in docs, comments, commit messages or UI copy — use "I" for author voice and "you" when addressing users.

## Agent workflow

- For tasks spanning unrelated areas, fan out read-only investigations to parallel explore agents, then implement and verify in one agent so edits do not conflict.

## Commands

- `bun install` — package manager is Bun 1.4.4 (`.bun-version`, `package.json`, `bun.lock`); do not use npm/yarn. CI uses `bun install --frozen-lockfile`.
- `bun run build` — full build to `out/dist/{chromium,firefox}`. `build:prod` minifies; `release` also zips to `out/release/`.
- `bun run dev:chromium` / `dev:firefox` — watch mode (esbuild + sass) plus `web-ext run`.
- `bun run check` — one parallel pass: prettier --write, eslint --fix, `svelte-check --tsgo --incremental`, and `tsgo --noEmit` for unused symbols, then a cached prettier/eslint re-check when fixing. Caches live in `node_modules/.cache` and `.svelte-check/` (gitignored); `tsgo` comes from `@typescript/native-preview` and falls back to `tsc` when missing. Narrow with `--svelte`, `--tsc`, `--eslint`, `--prettier`; `--fix` forces the fix step. CI runs `bun run check`, `bun test`, then `bun run build:prod`.
- `bun test` — run all; `bun test <file>` for one. Test files mirror source paths under `tests/` and start with `// @ts-nocheck` because bun globals aren't in the extension TS program.
- `bun run browser <command>` — drive the built extension in headless Chromium or Firefox (`--browser chromium|firefox`): `shot`, `eval`, `scenario <name>|all`, and session steps `set`, `get`, `open-settings`, `watch`, `wait` joined with `then`. Build first (`bun run build`). Details and scenario list in [docs/testing.md](../docs/testing.md).
- `bun run test:e2e` — every browser scenario in sequence (`bun run browser scenario all`), exit code 1 if any fails. Needs `bun run build` first.
- TypeScript is pinned to 6.0.3: template generation needs its compiler API, and Svelte Check/typescript-eslint do not support TypeScript 7 yet.

## Branding and manifests (easy to get wrong)

- Source is written as `StyleShift` / `styleshift` / `STYLESHIFT`; `utils/shared/branding.ts::applyBranding` replaces these at build time with `name` / lowercase `name` / `code_name` from `extension.config.json`. Never hardcode "NewTube" in `src/` and never rename the tokens there — change `extension.config.json` instead.
- `extension.config.json` is the version source of truth. `src/entrypoints/manifest.json` version and store host permissions are overwritten/augmented by the build — do not hand-edit them to release. `code_name` is the uppercase token used by `applyBranding` for `STYLESHIFT`.
- Firefox output also rewrites `-webkit-*` CSS to `-moz-*` and converts MV3 `background.service_worker` to `background.scripts`. Write webkit-style CSS for backgrounds/sliders.

## Branching and release

- PRs target `dev`; CI runs on `dev` and `main`. Release is a `dev` -> `main` PR, tag `v<version>` from `extension.config.json`, then the GitHub workflows build and upload to Chrome Web Store / AMO.

## Structure

- `src/core/` — bootstrap/lifecycle (`index.ts`), communication, storage, theme engine, runtime controller.
- `src/settings/` — setting registry, engine (behaviors/conditions/listeners), persisted schema types.
- `src/extensions/youtube/` — YouTube-specific defaults, add-ons, injected scripts.
- `src/ui/` — Svelte 5 UI (settings, themes, highlight/quick-customize, window factory); runes live in `.svelte.ts` files.
- `src/ui/components/youtube/` — reusable YouTube preview mockups (`YoutubeHomePreview`, `YoutubeThumbnailPreview`) and their pure resolvers; import with `@ui/components/youtube/...`.
- `src/entrypoints/` — background service worker, `manifest.json`, settings HTML, and vendored `modules/*.js` (bundled by `utils/builder-modules.ts`, kept as esm externals).
- `utils/` — build tooling and dev tools such as the browser harness in `utils/browser/` (never shipped). `out/` is build output, gitignored; do not edit.
- Layout rules: Svelte views live in a `views/` subfolder of their area; logic (`.ts`, `*.svelte.ts`) stays at the area root or a named logic subfolder. Tests mirror `src/` under top-level `tests/`. Color tokens live in `src/styles/variables.scss`. Prefer simple, obvious names (e.g. `base`, not `primitives`).

## Conventions and gotchas

- Path aliases are resolved by esbuild from `tsconfig.json` `paths` (e.g. `@renderers`, `@controls`, `@base` exist only there). `utils/shared/aliases.ts` adds a smaller set (`@functions` exists only there) for bundles built outside the tsconfig scope, such as the background bundle and temp entries. The two lists intentionally differ — add new source aliases to `tsconfig.json`.
- Persisted settings are canonical: legacy fields `Selector`, `Highlight_color`, `setup_` are rejected by `assertCanonicalPersistedItems` (see `src/settings/types/persistedSettings.ts`); do not reintroduce them, migration is required.
- Log through `@shared/logger` (`logger.info(category, ...)`), never `console`; category colors are hashed in `src/core/utils/logFormat.ts`.
- ESLint enforces camelCase/UPPER_CASE variables and camelCase functions/params; `svelte-check` treats unused CSS selectors as errors.
- Tutorial steps are data-driven: gate behavior (spotlight, panel, actions) off step fields and helpers like `hasSpotlight()`, never branch on hardcoded step `id`s in UI code or generic rule tests. To suppress the spotlight for a step, set `spotlight: false` on that step.
- Docs split: `docs/` is for humans only (how to build, test, contribute). Anything for agents (this file, skills, agent notes) lives in `.agents/`. Root `AGENTS.md` and `CLAUDE.md` are symlinks to `.agents/AGENTS.md` so tools auto-load it.
- `.plan/` is gitignored. `*.md` is ignored except `README.md`, `CONTRIBUTING.md`, `docs/**/*.md`, `.agents/**/*.md` and the root `AGENTS.md`/`CLAUDE.md` links: add a `!` exception in `.gitignore` before committing any other doc.

## Store API (verified)

- Verify against the real backend before writing store-facing code; never assume endpoint/field shapes.
- User profiles: `GET {store_api}/users/profile?userId={id}` returns `{ user: { id, name, avatarUrl, ... }, themes, ... }`. There is NO `GET /users/:id` endpoint.
- User fields are `name` (not `displayName`) and nullable `avatarUrl`; fall back to `@${id.slice(0, 8)}` for names and an initial-letter avatar when missing (mirrors the store frontend's `UserAvatar`).
- Profile page URL is `{store_origin}/profile?userId={id}` (origin from `store_origin[0]`, fallback to origin of `store_url`).
- Theme list/detail payloads carry flat `ownerId`; single-theme fetch has no embedded owner — per-user profile fetch is required.
