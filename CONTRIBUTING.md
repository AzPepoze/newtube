# Contributing to NewTube

First off, thank you for considering contributing to NewTube! It's people like you that make NewTube a great everyone.

## How Can I Contribute?

### Reporting Bugs

- Check the [Issues](https://github.com/AzPepoze/NewTube/issues) to see if the bug has already been reported.
- If not, open a new issue using the [Bug report form](https://github.com/AzPepoze/NewTube/issues/new?template=bug_report.yml).

### Suggesting Features

- Open a new issue using the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.md).

### Pull Requests

1. **Branching**:
   > [!IMPORTANT]
   > Please make sure to select the target branch `dev` before submitting pull requests.
2. **Setup**: Follow the instructions in the [README.md](README.md#build-from-source) to set up your development environment.
3. **Commit Messages**: Use clear and descriptive commit messages.
4. **Code Quality**: Ensure your code follows the project's styling and passes the check (`bun run check`).
5. **Tests**: Run the unit tests (`bun test`) and, for UI changes, the browser tests. See [Testing](#testing).

## Development Setup

See the [README.md](README.md) for instructions on:

- [Prerequisites](README.md#prerequisites)
- [Building from source](README.md#build-from-source)
- [Development workflow](README.md#development)

## Testing

Run these before you open a pull request. CI runs the same steps.

| Check                                       | Command                         |
| ------------------------------------------- | ------------------------------- |
| Code check (Prettier, ESLint, Svelte check) | `bun run check`                 |
| Unit tests (`tests/`, mirrors `src/`)       | `bun test` or `bun test <file>` |
| Production build                            | `bun run build:prod`            |

### Browser tests

`utils/browser/` drives the built extension in headless Chromium or Firefox on real YouTube. Build first with `bun run build`. It needs `/usr/bin/chromium` (or `CHROMIUM_BIN`) and `/usr/bin/firefox` (or `FIREFOX_BIN`). Each browser gets a free debug port, so runs do not clash. `--port N` sets one yourself.

Fast loop, one browser for many commands:

1. Start a browser once: `bun run browser start` (add `--browser firefox` for Firefox). It prints the session: port, pid and profile.
2. Run commands. Each one attaches to the running browser instead of launching a new one, so a command takes about a second: `bun run browser eval "document.title"`.
3. Batch settings: `bun run browser cases '[{"EnableControlPanelAutohide":true},{"EnableControlPanelAutohide":false}]' then measure "document.readyState"`. It applies each case (one reload each) and prints one JSON row per case.
4. Check the state with `bun run browser status`. It lists each session and whether it is `live` or `idle`.
5. Stop when done: `bun run browser stop`. It closes every session and deletes its profile.

A session shuts itself down when no command has used it for 30 minutes. The next command notices and drops it.

```bash
bun run test:e2e                            # every scenario on Chromium and Firefox, exits 1 on any failure
bun run browser scenario timestamp          # one scenario on both browsers, each in its own fresh browser
bun run browser shot --browser firefox      # screenshot of YouTube home
bun run browser eval "document.title"       # run page JS, print the result
bun run browser set EnableControlPanelAutohide false then watch "<video url>" then wait 3000
bun run browser set-many '{"EnableControlPanelAutohide":false,"EnableControlPanelBlur":true}'
```

- Without a session, each command launches its own browser on a free port and closes it. Its profile is fresh.
- Steps (`set`, `set-many`, `get`, `open-settings`, `watch`, `wait`, `eval`, `shot`, `cases`, `measure`) run in one browser when joined with `then`. Start the chain with `open-settings` or `watch` so a YouTube page is loaded. Steps use Chromium unless you pass `--browser firefox`.
- `files <path>[,<path>...]` arms the next file chooser so it gets those files instead of a dialog. Put it right before the step that opens the picker, e.g. `files /abs/theme.zip then eval "<click import>"`. The chooser must open within 10 s, or the run fails. Paths are resolved to absolute; a missing file fails the run. Chromium only. `eval` clicks with a user gesture, so pages may open a picker from it.
- Root keys: `set`, `set-many` and `get` write and read the keys in `EXTERNAL_STORAGE_KEYS` (`src/core/storage/storageKeys.ts`, e.g. `developerMode`) at the storage root, the same place the extension saves them, not inside `currentSettings`.
- `measure "<js>"` (or `measure --file <path>`) prints one JSON row. After `cases`, it prints one row per case with `case`, `settings`, `value` and `ms`.
- Scenarios: `home`, `welcome`, `themes`, `dialog`, `timestamp`, `logo-sync`, `settings-nav`, `guide-hide-rules`, `all`. A scenario runs on both browsers unless you pass `--browser`, and always launches its own fresh browser, because `welcome` needs a first run.
- Scenario and `shot` step screenshots go to `out/shots/chromium/` and `out/shots/firefox/`. The session file is `out/browser-session.json`.
- To add a scenario, add an async function to `utils/browser/scenarios.ts` (use `expect`, `waitFor`, `setUserSetting`) and list it in `SCENARIOS`.
- Console: every run records page console messages, errors and exceptions to `out/browser-console.log` (`browser start` clears it). `bun run browser logs --errors` prints the errors and exits 1 if there are any. A scenario fails when it logs an error while it runs. Failed requests to YouTube's own hosts (`IGNORED_REQUEST_HOSTS` in `utils/browser/console.ts`) don't count.
- `bun run browser reload-extension` (Chromium only) reloads the built extension while pages stay open; their old content script can then log errors. Extension background workers are not captured.

### Releases

1. Open a pull request from `dev` to `main`.
2. After the merge, run `bun run browser scenario guide-hide-rules` and check it passes.
3. Push the tag `v<version>` (version from `extension.config.json`).
4. The tag runs the `release` workflow, then `store` uploads to the stores. You can also run `store` by hand.

---

Feel free to join our [Discord](https://discord.gg/BgxvVqap4G) for faster communication!
