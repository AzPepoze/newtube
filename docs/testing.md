# Testing

This page covers the three checks in the project: unit tests, the code check, and the browser harness that drives the built extension in a real browser.

## Unit tests and code check

| Check            | Command              | What it does                                                                        |
| ---------------- | -------------------- | ----------------------------------------------------------------------------------- |
| Unit tests       | `bun test`           | Runs every `*.test.ts` under `tests/` with `bun:test`. Pass a path to run one file. |
| Code check       | `bun run check`      | Prettier, ESLint, Svelte check and unused-symbol check in one pass.                 |
| Production build | `bun run build:prod` | Minified build of both browsers into `out/dist/`.                                   |

Run `bun run check` and `bun test` before you open a pull request. CI runs the same steps.

## Browser harness

The harness lives in `utils/browser/`. It starts a headless browser with the built extension loaded, opens YouTube, and runs steps or checks. It is a dev tool and is never shipped.

### Before you start

1. Build the extension: `bun run build`. The harness loads `out/dist/chromium` or `out/dist/firefox`.
2. Make sure nothing else uses the debug ports: `9222` (Chromium) and `9223` (Firefox).
3. Chromium needs a binary at `/usr/bin/chromium`, or set `CHROMIUM_BIN`. Firefox needs `/usr/bin/firefox`, or set `FIREFOX_BIN`.

### Commands

Run from the repo root. `--browser` defaults to `chromium`. Use `--browser firefox` for Firefox.

| Command                                         | What it does                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------ |
| `bun run browser shot`                          | Screenshot of YouTube home into `out/shots/shot-<browser>.png`.          |
| `bun run browser eval "<js>"`                   | Run a page expression and print the JSON result.                         |
| `bun run browser scenario <name>`               | Run one scenario (see the table below).                                  |
| `bun run browser scenario all`                  | Run every scenario, each in a fresh browser. Same as `bun run test:e2e`. |
| `bun run browser <step> [args] then <step> ...` | Run steps in one browser session (see the table below).                  |

`shot` and `eval` take `--url URL` to change the page, and `--width N` to change the viewport width.

### Steps

Steps run in one browser session. Join them with the word `then`:

```sh
bun run browser set EnableControlPanelAutohide false then watch "https://www.youtube.com/watch?v=aqz-KE-bpKQ" then wait 3000
```

| Step                          | What it does                                                                                               | Chromium | Firefox |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------- | -------- | ------- |
| `set <settingId> <jsonValue>` | Writes the setting into extension storage (same shape as the extension's own save), then reloads the page. | yes      | no      |
| `get <settingId>`             | Prints the stored value of a setting.                                                                      | yes      | no      |
| `open-settings`               | Opens YouTube home, clicks the StyleShift button and waits for the settings window.                        | yes      | yes     |
| `watch <videoUrl>`            | Opens a watch page and waits for the player.                                                               | yes      | yes     |
| `wait <ms>`                   | Pauses for the given time.                                                                                 | yes      | yes     |

`set` and `get` read and write `chrome.storage.local` from the extension's background worker. Firefox has no way to reach that worker from the harness yet, so these two steps stop with a clear message on Firefox. Use Chromium for them.

Each run starts from a clean profile. A value set in one command does not survive into the next command. Put the steps you need into one `then` chain.

### Scenarios

| Scenario       | What it checks                                                                                                                                                                                                                                                                   | Output                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `home`         | The StyleShift button is on the page.                                                                                                                                                                                                                                            | `home.png`                              |
| `welcome`      | First-run welcome: confirm, every step, Next on the look step, tutorial prompt.                                                                                                                                                                                                  | four `welcome-*.png` files              |
| `themes`       | Settings > Themes opens Theme Manager; every preset name is listed and each card renders the mock.                                                                                                                                                                               | `themes-installed.png`                  |
| `dialog`       | The Save prompt fades out. Its backdrop blur follows the Glass UI setting.                                                                                                                                                                                                       | `dialog-opaque.png`, `dialog-glass.png` |
| `timestamp`    | With the control bar auto-hide off, the playback clock (`.ytp-time-current`) moves over 5 seconds on a long public video. Reports PASS, FAIL-DISPLAY (video time moved but the displayed clock did not) or INCONCLUSIVE (video did not play after one retry). Only PASS exits 0. | `timestamp.png`                         |
| `logo-sync`    | Prints the computed fill of the logo play button for each state of the logo sync settings. Reports only; settings not in the defaults table are skipped.                                                                                                                         | none                                    |
| `settings-nav` | Clicks every sidebar item of the settings window.                                                                                                                                                                                                                                | `settings-1.png` ... `settings-N.png`   |
| `all`          | Runs every scenario in sequence, prints each result with its time, and exits 1 if any failed.                                                                                                                                                                                    | per scenario                            |

Every command prints its elapsed time at the end. `scenario all` prints a summary table.

### Output

- Screenshots and results: `out/shots/`. Read the screenshots to judge the layout.
- Temporary browser profiles: `out/browser-profiles/`, removed after each run.
- A failed check exits with code 1 and prints which check failed.

### Adding a scenario

Add an async function to `utils/browser/scenarios.ts`. It gets a driver and returns the screenshot file names it wrote. Then add it to `SCENARIOS`:

```ts
export async function badgeVisible(driver: Driver): Promise<string[]> {
	await openYoutube(driver);
	const visible = await driver.evaluate<boolean>("!!document.querySelector('#NEWTUBESET')");
	expect(visible, "the StyleShift button is on the page");
	await shot(driver, "badge-visible");
	return ["badge-visible.png"];
}

export const SCENARIOS = {
	// existing scenarios ...
	"badge-visible": badgeVisible,
} as const;
```

Use `expect(condition, message)` for checks, `waitFor` to poll for a page state, and `setUserSetting(driver, id, value)` to change a setting first. Keep the names of new scenarios short and lowercase with dashes.

Add a unit test under `tests/utils/browser/` for any pure helper you add.

## Troubleshooting

- **Port in use:** close the other browser or stop the process that holds `9222` or `9223`.
- **Firefox process left running:** the harness stops it by its debug port. If a port stays busy, find the process with `ps -eo pid,args | grep remote-debugging-port` and stop it.
- **No account:** headless Chromium cannot show the signed-in YouTube feed.
- **Names in the page:** the extension name comes from the build. Match the built text, not the source name.
