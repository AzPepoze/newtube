---
name: browser-check
description: Check the built StyleShift extension in a real browser (headless Chromium or Firefox) by taking screenshots, running page scripts, changing settings, and running the scenarios (welcome, themes, dialog, timestamp, logo-sync, settings-nav, home, guide-hide-rules). Use when the user asks to see, test or verify the extension on YouTube, or to check a UI change in the real page.
---

# Browser Check

Drive the built extension in a real browser and look at the result. The tool is in `.agents/browser/`.

## Before you start

1. Build the extension: `bun run build`. The tool loads `out/dist/chromium` or `out/dist/firefox`.
   It needs `/usr/bin/chromium` (or `CHROMIUM_BIN`) and `/usr/bin/firefox` (or `FIREFOX_BIN`).
2. Ports are picked free per run, so nothing to free. Pass `--port N` only to pin one.

## Commands

Run from the repo root. `--browser` defaults to `chromium`.

| Command                                                                   | What it does                                                               |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `bun run browser start [--browser firefox]`                               | Start a browser that stays up; prints its session (port, pid, profile)     |
| `bun run browser status`                                                  | List running sessions with `live` or `idle`                                |
| `bun run browser stop`                                                    | Stop every session, delete its profile and the session file                |
| `bun run browser shot --browser chromium`                                 | Screenshot YouTube home into `out/shots/shot-chromium.png`                 |
| `bun run browser eval "document.title" --browser firefox`                 | Run a page expression, print the JSON result                               |
| `bun run browser scenario home`                                           | Home page screenshot on both browsers (always fresh browsers)              |
| `bun run browser scenario all`                                            | Every scenario on both browsers, with timings (`bun run test:e2e`)         |
| `bun run browser set EnableControlPanelAutohide false then watch "<url>"` | Write a setting, reload, open a watch page (one session)                   |
| `bun run browser set-many '{"A":false,"B":true}'`                         | Write several settings, reload once                                        |
| `bun run browser cases '[{"A":true},{"A":false}]' then measure "<js>"`    | Per case: write settings, reload, run JS, print one JSON row               |
| `bun run browser get EnableControlPanelAutohide`                          | Print a stored setting                                                     |
| `bun run browser open-settings`                                           | Open YouTube home and the StyleShift settings window                       |
| `bun run browser wait 2000`                                               | Pause; joins other steps with `then`                                       |
| `bun run browser files /abs/theme.zip then eval "<click>"`                | Next file chooser gets the file (Chromium only; chooser must open in 10 s) |
| `bun run browser measure "<js>"`                                          | Run page JS, print one JSON row; `--file <path>` reads the JS from a file  |
| `bun run browser logs [--errors]`                                         | Print captured console lines; `--errors` exits 1 when there are any        |
| `bun run browser reload-extension`                                        | Reload the built extension, pages stay open (Chromium only)                |

Fast loop: run `start` once, then the commands above attach to that browser (about a second each). Run `stop` when done. A session with no command for 30 minutes shuts down on the next command. Without a session, each command launches and closes its own browser.

Steps joined with `then` run in one browser session; start a chain with `open-settings` or `watch` so a YouTube page is loaded. `eval` runs as a user gesture, so a click from it may open a file picker. On Firefox, `set`, `set-many`, `get` and `cases` go through its Remote Debugging Protocol.

`set`, `set-many` and `get` write root keys (the keys in `EXTERNAL_STORAGE_KEYS`, e.g. `developerMode`) at the storage root, not in `currentSettings`. `files <path>[,<path>...]` must come before the step that opens the file picker, and needs Chromium.

## Scenarios

A scenario runs on both browsers unless `--browser` says one, always in a fresh browser.

| Scenario           | Checks                                                                              |
| ------------------ | ----------------------------------------------------------------------------------- |
| `home`             | StyleShift button is on the page                                                    |
| `welcome`          | Confirm, welcome steps, Next on the look step, tutorial prompt                      |
| `themes`           | Settings > Themes opens Theme Manager; each preset name shown; each card has a mock |
| `dialog`           | Save prompt fades out; backdrop blur follows Glass UI                               |
| `timestamp`        | Control bar auto-hide off: the playback clock moves over 5 s; fails if it does not  |
| `logo-sync`        | Prints the logo play button fill for each sync setting state (report only)          |
| `settings-nav`     | Clicks every settings sidebar item, screenshot each as `settings-<n>.png`           |
| `guide-hide-rules` | Guide hide rules never hide Home or Subscriptions                                   |

To add one: write an async function in `.agents/browser/scenarios/` (use `expect`, `waitFor`, `setUserSetting`) and list it in `SCENARIOS` in `scenarios/index.ts`.

## How it works

| Browser  | Launch                                                                                   | Control                                  |
| -------- | ---------------------------------------------------------------------------------------- | ---------------------------------------- |
| Chromium | Direct headless launch with `--load-extension`, fresh profile in `out/browser-profiles/` | Chrome DevTools Protocol on a free port  |
| Firefox  | `web-ext run` (installs the add-on in a temp profile), headless                          | WebDriver BiDi; storage over Firefox RDP |

A one-off command starts from a clean profile and closes its browser when done. A started session keeps its profile between commands, so a setting written by one command is still there for the next, until `stop`. Scenarios always start clean, so the first-run welcome shows every time.

## Notes

- After any check, run `bun run browser logs --errors`. A logged error fails the check.
- A one-off `shot` writes `out/shots/shot-<browser>.png`. Scenarios and the `shot` step write to `out/shots/<browser>/`.
- Files: the session is `out/browser-session.json`, the console log `out/browser-console.log` (`start` clears it). Failed requests to YouTube's own hosts (`IGNORED_REQUEST_HOSTS` in `.agents/browser/console.ts`) don't count as errors.
- Extension background workers are not captured. After `reload-extension`, old content scripts can log errors.
- A failed check exits with code 1 and prints which assertion failed.
- Firefox `web-ext` does not always remove its Firefox process on exit. `stop` and one-off runs kill every process with the run's `--remote-debugging-port`. If a session file is left behind after a crash, `status` marks it `stale` and the next command removes it.
- Headless Chromium cannot show YouTube's signed-in feed. Anything that needs an account is out of reach.
- Names in the page come from the build: `StyleShift` shows as the configured name, e.g. `NewTube`. Match with the built text.
