---
name: browser-check
description: Check the built StyleShift extension in a real browser (headless Chromium or Firefox) by taking screenshots, running page scripts, changing settings, and running the scenarios (welcome, themes, dialog, timestamp, logo-sync, settings-nav). Use when the user asks to see, test or verify the extension on YouTube, or to check a UI change in the real page.
---

# Browser Check

Drive the built extension in a real browser and look at the result. Tool in `utils/browser/`, tracked by git. Full guide: [CONTRIBUTING.md](../../../CONTRIBUTING.md#testing).

## Before you start

1. Build the extension: `bun run build`. The tool loads `out/dist/chromium` or `out/dist/firefox`.
2. Make sure nothing else holds ports `9222` (Chromium) or `9223` (Firefox).

## Commands

Run from the repo root. `--browser` defaults to `chromium`.

| Command                                                                   | What it does                                                         |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `bun run browser shot --browser chromium`                                 | Screenshot YouTube home into `out/shots/shot-chromium.png`           |
| `bun run browser eval "document.title" --browser firefox`                 | Run a page expression, print the JSON result                         |
| `bun run browser scenario home`                                           | Home page screenshot                                                 |
| `bun run browser scenario all`                                            | Every scenario in its own browser, with timings (`bun run test:e2e`) |
| `bun run browser set EnableControlPanelAutohide false then watch "<url>"` | Write a setting, reload, open a watch page (one session)             |
| `bun run browser get EnableControlPanelAutohide`                          | Print a stored setting (Chromium only)                               |
| `bun run browser open-settings`                                           | Open YouTube home and the StyleShift settings window                 |
| `bun run browser wait 2000`                                               | Pause; joins other steps with `then`                                 |

Steps joined with `then` run in one browser session. `set` and `get` need Chromium: on Firefox they stop with a clear message.

## Scenarios

| Scenario       | Checks                                                                              |
| -------------- | ----------------------------------------------------------------------------------- |
| `home`         | StyleShift button is on the page                                                    |
| `welcome`      | Confirm, welcome steps, Next on the look step, tutorial prompt                      |
| `themes`       | Settings > Themes opens Theme Manager; each preset name shown; each card has a mock |
| `dialog`       | Save prompt fades out; backdrop blur follows Glass UI                               |
| `timestamp`    | Control bar auto-hide off: the playback clock moves over 5 s; fails if it does not  |
| `logo-sync`    | Prints the logo play button fill for each sync setting state (report only)          |
| `settings-nav` | Clicks every settings sidebar item, screenshot each as `settings-<n>.png`           |

## How it works

| Browser  | Launch                                                                                   | Control                               |
| -------- | ---------------------------------------------------------------------------------------- | ------------------------------------- |
| Chromium | Direct headless launch with `--load-extension`, fresh profile in `out/browser-profiles/` | Chrome DevTools Protocol on port 9222 |
| Firefox  | `web-ext run` (installs the add-on in a temp profile), headless                          | WebDriver BiDi on port 9223           |

Each run starts from a clean profile, so the first-run welcome shows every time. A value set in one command does not carry into the next. The tool closes its browser when done.

## Notes

- A failed check exits with code 1 and prints which assertion failed.
- Firefox `web-ext` does not always remove its Firefox process on exit. The tool kills it by its port argument. If a port stays busy, kill the process named in `ps -eo pid,args | grep remote-debugging-port`.
- Headless Chromium cannot show YouTube's signed-in feed. Anything that needs an account is out of reach.
- Names in the page come from the build: `StyleShift` shows as the configured name, e.g. `NewTube`. Match with the built text.
