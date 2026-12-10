<h1 align="center">
  <img src="src/assets/branding/128.png" alt="Logo" width="128" height="128" style="border-radius: 20px;"/><br>
  ✦ NEWTUBE ✦
</h1>

<p align="center">
  <strong>◈ A modern YouTube style customizer extension ◈</strong>
  <br>
  <strong>◈ Powered by StyleShift (Custom Style Engine) ◈</strong>
</p>

<p align="center">
  <a href="https://github.com/AzPepoze/NewTube/releases/latest">
    <img src="https://img.shields.io/github/v/release/AzPepoze/NewTube?style=for-the-badge&label=%E2%97%88%20RELEASE%20%E2%97%88&labelColor=white&color=white" alt="Latest Release">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/AzPepoze/NewTube?style=for-the-badge&label=%E2%97%88%20LICENSE%20%E2%97%88&labelColor=white&color=white" alt="License">
  </a>
  <a href="https://github.com/AzPepoze/NewTube/stargazers">
    <img src="https://img.shields.io/github/stars/AzPepoze/NewTube?style=for-the-badge&label=%E2%97%88%20STARS%20%E2%97%88&labelColor=white&color=white" alt="Stars">
  </a>
</p>

---

### Chrome Web Store Statistics

<p align="center">
  <img src="https://img.shields.io/chrome-web-store/users/dnjjchajjdnfbjhjclmilicgheglcopj?style=for-the-badge&label=%E2%97%88%20ACTIVE%20USERS%20%E2%97%88&labelColor=white&color=white" alt="Chrome Users">
  <img src="https://img.shields.io/chrome-web-store/rating/dnjjchajjdnfbjhjclmilicgheglcopj?style=for-the-badge&label=%E2%97%88%20AVERAGE%20RATING%20%E2%97%88&labelColor=white&color=white" alt="Chrome Rating">
  <img src="https://img.shields.io/chrome-web-store/stars/dnjjchajjdnfbjhjclmilicgheglcopj?style=for-the-badge&label=%E2%97%88%20TOTAL%20RATINGS%20%E2%97%88&labelColor=white&color=white" alt="Chrome Stars">
</p>

---

### Firefox Add-on Statistics

<p align="center">
  <img src="https://img.shields.io/amo/users/newtube-youtubestylecustomizer?style=for-the-badge&label=%E2%97%88%20DAILY%20USERS%20%E2%97%88&labelColor=white&color=white" alt="Firefox Users">
  <img src="https://img.shields.io/amo/dw/newtube-youtubestylecustomizer?style=for-the-badge&label=%E2%97%88%20WEEKLY%20INSTALLS%20%E2%97%88&labelColor=white&color=white" alt="Firefox Weekly Installs">
  <img src="https://img.shields.io/amo/v/newtube-youtubestylecustomizer?style=for-the-badge&label=%E2%97%88%20LATEST%20VERSION%20%E2%97%88&labelColor=white&color=white" alt="Firefox Version Status">
</p>

---

# Quick Links

- ### [Report Issues or Suggest Features](CONTRIBUTING.md)
- ### [Join my discord](https://discord.gg/BgxvVqap4G) (fastest way to contact me) </b>
- ### [Development Status](https://github.com/users/AzPepoze/projects/1)

---

# Table of Contents

- [Install the Extension](#install-the-extension)
  - [Browser store](#browser-store)
  - [Releases](#releases)
- [Statistics](#statistics)
  - [Chrome Web Store Statistics](#chrome-web-store-statistics)
  - [Firefox Add-on Statistics](#firefox-add-on-statistics)
- [Prerequisites](#prerequisites)
- [Build from Source](#build-from-source)
- [Development](#development)
- [Stars](#stars)

---

# Install the Extension

- #### Browser store

<p align="center">
  <a href="https://chrome.google.com/webstore/detail/youtube-style-customizer/dnjjchajjdnfbjhjclmilicgheglcopj">
    <img src="https://img.shields.io/chrome-web-store/v/dnjjchajjdnfbjhjclmilicgheglcopj?style=for-the-badge&label=%E2%97%88%20CHROME%20%E2%97%88&labelColor=white&color=white&logo=google-chrome" alt="Chrome Web Store">
  </a>
  <a href="https://addons.mozilla.org/firefox/addon/newtube-youtubestylecustomizer/">
    <img src="https://img.shields.io/amo/v/newtube-youtubestylecustomizer?style=for-the-badge&label=%E2%97%88%20FIREFOX%20%E2%97%88&labelColor=white&color=white&logo=firefox-browser" alt="Firefox Add-ons">
  </a>
</p>

- #### [Releases](https://github.com/AzPepoze/NewTube/releases/latest)
  - **Chromium**: For browsers based on the Chromium engine, such as Google Chrome, Microsoft Edge, Opera, Brave, and Vivaldi.
  - **Firefox**: For Mozilla Firefox and browsers based on the Gecko engine.

---

# Development

## Prerequisites

- [Bun](https://bun.sh/) 1.4.4 (pinned in `package.json`)
- [Firefox](https://www.firefox.com) (for web-ext testing)

TypeScript stays pinned to 6.0.3 because template generation uses its compiler API, and
Svelte Check and typescript-eslint do not support TypeScript 7 yet. TypeScript 7.0 does not provide
the compiler API. Upgrade TypeScript when these tools support the new compiler together.

## Build from Source

1. **Clone & Enter:**

   ```bash
   git clone https://github.com/AzPepoze/NewTube
   cd NewTube
   ```

2. **Install Dependencies:**

   ```bash
   bun install --frozen-lockfile
   ```

3. **Build:**

   ```bash
   bun run build
   ```

   The output will be in the `out/dist` directory.

Run the extension in development mode with hot-reloading:

```bash
# For Chromium
bun run dev:chromium

# For Firefox
bun run dev:firefox
```

---

### Stars

<div align="center">
  <a href="https://www.star-history.com/#AzPepoze/NewTube&type=date&legend=top-left">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=AzPepoze/NewTube&type=date&theme=dark&legend=top-left" />
      <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=AzPepoze/NewTube&type=date&legend=top-left" />
      <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=AzPepoze/NewTube&type=date&legend=top-left" width="600" />
    </picture>
  </a>
  <br>
  <br>
  <strong>✦ Made with ♥︎ by AzPepoze ✦</strong>
</div>
