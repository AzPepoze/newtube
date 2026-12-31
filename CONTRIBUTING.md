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

`.agents/browser/` drives the built extension in headless Chromium or Firefox on real YouTube. Build first with `bun run build`.

```bash
bun run test:e2e                      # every scenario on both browsers, exits 1 on any failure
bun run browser shot                  # screenshot of YouTube home
bun run browser logs --errors         # console errors of the last run, exits 1 if any
```

All commands, scenarios and settings: [the browser check skill](.agents/skills/browser-check/SKILL.md).

### Releases

1. Open a pull request from `dev` to `main`.
2. After the merge, run `bun run browser scenario guide-hide-rules` and check it passes.
3. Push the tag `v<version>` (version from `extension.config.json`).
4. The tag runs the `release` workflow, then `store` uploads to the stores. You can also run `store` by hand.

---

Feel free to join the [Discord](https://discord.gg/BgxvVqap4G) for faster communication!
