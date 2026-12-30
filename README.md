<p align="center">
  <img src="assets/logo.png" alt="Chain-Risk logo" width="120">
</p>

<h1 align="center">Chain-Risk Website (<code>chain-risk.github.io</code>)</h1>

<p align="center">
  <strong>Official documentation hub, engineering blog, and self-hosted interactive lab for <a href="https://github.com/Chain-Risk">Chain-Risk</a>.</strong>
</p>

<p align="center">
  <a href="https://github.com/Chain-Risk/chain-risk.github.io/actions/workflows/pages.yml"><img src="https://github.com/Chain-Risk/chain-risk.github.io/actions/workflows/pages.yml/badge.svg" alt="Deploy GitHub Pages"></a>
  <a href="https://chain-risk.github.io/"><img src="https://img.shields.io/badge/site-live-183d8e.svg" alt="Live Site"></a>
  <a href="https://github.com/Chain-Risk/chainrisk/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="Apache 2.0 License"></a>
  <img src="https://img.shields.io/badge/stack-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-brightgreen.svg" alt="Zero Build Step">
</p>

<p align="center">
  <a href="https://chain-risk.github.io/"><strong>Home</strong></a> ·
  <a href="https://chain-risk.github.io/docs.html"><strong>Docs</strong></a> ·
  <a href="https://chain-risk.github.io/blog.html"><strong>Blog</strong></a> ·
  <a href="https://chain-risk.github.io/game.html"><strong>Play <code>hackme.enc</code> Game</strong></a>
</p>

---

## Meet Oswald the Octopus 🐙

<p align="center">
  <img src="assets/oswald.jpg" alt="Oswald the Octopus — official mascot of Chain-Risk" width="200">
</p>

Say hello to **Oswald the Octopus**, the official mascot of the **Chain-Risk** organization! With eight tentacles wrapped around your dependency graph and a shield against sneaky supply-chain surprises, Oswald keeps watch across `chainrisk` CLI, `ChainRisk-Lens`, and `OpenMachine`.

---

## What's Inside the Site

| Page | Purpose |
| :--- | :--- |
| **[`index.html`](index.html)** | Flat Swiss-grid homepage with light/dark theme toggle, interactive `#blast-graph` simulation, synchronized 3-way SBOM workbench (`chainrisk` / `.chainrisk.json` / `ChainRisk-Lens`), full-bleed cobalt proof band, product overview, honest status rows, and blog highlights. |
| **[`docs.html`](docs.html)** | Unified installation, verification, CLI reference, supported formats, policy profiles, `ChainRisk-Lens` multi-provider AI & BYOC auth, `OpenMachine` quick start, security model, and exit codes (`0–4`). |
| **[`game.html`](game.html)** | Self-hosted **Case File: `hackme.enc`** interactive 5-round A/B/C/D investigation game teaching real `chainrisk` CLI and `ChainRisk-Lens` commands with live graph highlighting, simulated terminal output, evidence board, and incident briefing verdict. |
| **[`blog.html`](blog.html)** | Engineering blog with tag filtering, featuring two posts on **`chainrisk` CLI `v1.2.0`**: [license governance / EPSS / KEV / fleet mode](blog/chainrisk-v1-2-release.html) and [offline risk intelligence scaling](blog/offline-intel-and-fleet-scale.html). |
| **[`assets/search-index.json`](assets/search-index.json)** | Client-side instant search index (`/` or `⌘K` on desktop, full-width drawer on mobile). |

---

## Design & Mobile Engineering

- **Zero build step:** Pure HTML, vanilla CSS ([`assets/styles.css`](assets/styles.css)), and vanilla JS ([`assets/app.js`](assets/app.js), [`assets/game.js`](assets/game.js)).
- **Typography & palette:** `Commissioner` + `JetBrains Mono`, flat `1px` hairline borders, dual light/dark palettes (ice-blue `#E8EEF6`, cobalt `#183D8E`, amber `#EBA644`, coral `#C6522E`).
- **Mobile-first (`360px–430px` Android & iOS):** Dedicated mutually exclusive search and navigation drawers, safe-area padding, `overflow-x: clip`, wrapping inline `<code>`, and bounded horizontal scroll wrappers for wide tables and `<pre>` blocks.

---

## Preview Locally

```bash
git clone https://github.com/Chain-Risk/chain-risk.github.io.git
cd chain-risk.github.io
python3 -m http.server 8123 --bind 127.0.0.1
# Open http://127.0.0.1:8123/
```

---

## Deployment

Pushes to `main` deploy automatically to **https://chain-risk.github.io/** via [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

## Community & License

- **Contributing:** [`Chain-Risk/.github/CONTRIBUTING.md`](https://github.com/Chain-Risk/.github/blob/main/CONTRIBUTING.md) (DCO `git commit -s` required)
- **Security Policy:** [`Chain-Risk/.github/SECURITY.md`](https://github.com/Chain-Risk/.github/blob/main/SECURITY.md)

Maintained by **Suman Mandal** ([@jijo-OO7](https://github.com/jijo-OO7)) under the **[Apache License 2.0](https://github.com/Chain-Risk/chainrisk/blob/main/LICENSE)**.
