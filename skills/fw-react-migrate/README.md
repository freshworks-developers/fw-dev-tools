<h1 align="center">Freshworks React Meta — Migrate</h1>

<p align="center"><strong>Migrate Platform 3.0 vanilla frontends to React Meta</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-3.0-blue?style=for-the-badge" alt="Platform 3.0">
  <img src="https://img.shields.io/badge/React-Meta-00a67e?style=for-the-badge" alt="React Meta">
  <img src="https://img.shields.io/badge/FDK-10.x-0052cc?style=for-the-badge" alt="FDK">
</p>

## Overview

**fw-react-migrate** converts existing PF 3.0 apps from vanilla `app/scripts/*.js` (or pre-meta React) to **React Meta** while preserving server, OAuth, and `requests.json`.

Requires **`platform-version: "3.0"`** — for 2.x use **fw-app-dev** `/fdk-migrate` first.

## Install

```bash
npx skills add https://github.com/freshworks-developers/fw-dev-tools --skill fw-react-migrate
```

```bash
claude plugin marketplace add freshworks-developers/fw-dev-tools
claude plugin install fw-react-migrate@freshworks-developers
```

## Slash commands

| Command | Purpose |
|---------|---------|
| `/fw-react-migrate` | Full or light migration |
| `/fw-react-migrate-review` | Pre-merge review |

## References

- **Patterns:** `references/patterns/` — entry bootstrap, multi-surface, flatten, server-trim, utils+tests
- **Before/after:** `references/before-after/` — pattern-specific migration walkthroughs

## Related skills

- **fw-new-react-app** — greenfield + add-surface
- **fw-app-dev** — manifest/OAuth/server lint
- **fw-setup** — toolchain

MIT
