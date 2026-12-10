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

`utils/browser/` drives the built extension in headless Chromium or Firefox on real YouTube. Build first with `bun run build`. It needs `/usr/bin/chromium` (or `CHROMIUM_BIN`) and `/usr/bin/firefox` (or `FIREFOX_BIN`), and free ports `9222` and `9223`.

```bash
bun run test:e2e                            # every scenario, exits 1 on any failure
bun run browser scenario timestamp          # one scenario
bun run browser shot --browser firefox      # screenshot of YouTube home
bun run browser eval "document.title"       # run page JS, print the result
bun run browser set EnableControlPanelAutohide false then watch "<video url>" then wait 3000
```

- Steps (`set`, `get`, `open-settings`, `watch`, `wait`, `eval`, `shot`) run in one session when joined with `then`, so you can change a setting and then check the page. Start the chain with `open-settings` or `watch` so a YouTube page is loaded. `set` and `get` work on Chromium only.
- Scenarios: `home`, `welcome`, `themes`, `dialog`, `timestamp`, `logo-sync`, `settings-nav`, `all`.
- Each run uses a fresh profile. Screenshots go to `out/shots/`.
- To add a scenario, add an async function to `utils/browser/scenarios.ts` (use `expect`, `waitFor`, `setUserSetting`) and list it in `SCENARIOS`.

---

Feel free to join our [Discord](https://discord.gg/BgxvVqap4G) for faster communication!
