# RAG Moderation Assistant (browser extension)

Manifest V3 **side panel** extension for **Chrome** and **Microsoft Edge**. It calls [Moderation-Tool-Universal](https://github.com/tompearson/Moderation-Tool-Universal) `POST /api/moderate` with the **RAG provider** (`NextDoor-prompt-production-28-rag`). Universal runs Bad Words pre-screen and forwards to [first-rag-system](https://github.com/tompearson/first-rag-system) — the extension never holds `RAG_SERVICE_SECRET`.

## Features

- Side panel: **Click on Text to Moderate** / **Paste** into content, optional post context, quick/detailed analysis
- Context menu: send selected page text to the side panel
- First-run **location modal** (US state dropdown, default Oregon); `chrome.storage.local` persistence
- Environment profiles: **local**, **production**, **custom** API origin
- Results: decision, reason, breakdown, report category, RAG sources, context impact, timings
- Optional **Email report** (Options toggle); **Open full report** when the API returns a saved `moderationHistoryId`
- First-run optional **report email** dialog (skippable); editable in Options

## Load unpacked (development)

1. From this repo, start the local API stack (sibling checkouts: `first-rag-system`, `Moderation-Tool-Universal` under `~/Projects`):

   ```bash
   npm run dev          # frees :8000/:3001 if busy, then RAG + Universal API (extension)
   npm run dev:full     # same + frees :3000; RAG + API + Universal Vite (guides at :3000/extension/…)
   ```

   Override paths if needed: `DEV_RAG_DIR=… DEV_UNIVERSAL_DIR=… npm run dev`. Manual steps: [docs/SMOKE_TEST.md](./docs/SMOKE_TEST.md).
2. Chrome: `chrome://extensions` → Developer mode → **Load unpacked** → this directory.
3. Edge: `edge://extensions` → same steps ([docs/EDGE_PORT.md](./docs/EDGE_PORT.md)).
4. Click the toolbar icon → side panel opens.
5. Confirm location → moderate sample text.

## Options

Right-click extension icon → **Options**, or open from `chrome://extensions`.

- Environment profile and custom origin
- Grant host permission for API origin
- `moderatorId` / `deviceId` (dev defaults)
- **Platform intelligence**: V28.0.114 **RAG** (default) or **no RAG** — same provider ids as Universal
- Reset location (re-shows first-run dialog)
- Saved full report: report email; open full report always on when available

## Environment profiles

| Profile | API origin | Notes |
|---------|------------|--------|
| **Production** (default) | `https://www.airesearchdog.net` | Fresh install / factory reset |
| Local | `http://127.0.0.1:3001` | Same machine as Universal dev server |
| Custom | User-entered `https://host` | |

Host access uses `optional_host_permissions` + runtime grant before the first moderate.

Optional **bring your own Gemini key** (non-RAG provider only): [docs/BYOK_GEMINI.md](docs/BYOK_GEMINI.md).

**Dev / QA:** adjust the shared-pool trial counter via **`sharedPoolModerationsUsed`** in **`chrome.storage.local`** (Console or DevTools **Extension storage → Local** on Options): [docs/SHARED_POOL_CONSOLE_DEBUG.md](docs/SHARED_POOL_CONSOLE_DEBUG.md).

## Project layout

```
manifest.json
background/service-worker.js   # fetch /api/moderate
sidepanel/                     # UI + location modal
options/
lib/                           # envProfiles, userSettings, usStates, moderateClient, …
docs/                          # store, Edge, smoke, prod auth spike
```

## Tests

```bash
node scripts/test-unwrap.mjs
```

Full stack: Universal `npm run test:rag-smoke` then manual matrix in [docs/SMOKE_TEST.md](./docs/SMOKE_TEST.md).

## Download latest build (sideload)

**On this site** (version + SHA256 + ZIP): [get-latest-extension](https://www.airesearchdog.net/extension/get-latest-extension)

**GitHub Releases:** [latest tagged ZIP](https://github.com/tompearson/rag-moderation-extension/releases/latest)

Install: [developer install guide](https://www.airesearchdog.net/extension/install-chrome-extension-developer). **Maintainers:** start with [docs/EXTENSION_BUILD_AND_RELEASE_OVERVIEW.md](./docs/EXTENSION_BUILD_AND_RELEASE_OVERVIEW.md) (maps to [RELEASE.md](./docs/RELEASE.md), [STORE_PACKAGING.md](./docs/STORE_PACKAGING.md), [EXTENSION_IDS_SIDELOAD_VS_STORE.md](./docs/EXTENSION_IDS_SIDELOAD_VS_STORE.md), and related docs).

## Store / production

See [docs/STORE_CHECKLIST.md](./docs/STORE_CHECKLIST.md), [docs/STORE_PACKAGING.md](./docs/STORE_PACKAGING.md), and [docs/PROD_AUTH_SPIKE.md](./docs/PROD_AUTH_SPIKE.md) before publishing to Chrome Web Store or Edge Add-ons.

```bash
npm run package:store   # dist/store/ + ZIP + latest-release.json + Universal downloads copy
npm run publish:latest-sideload   # package + sync guides + deploy:prod (maintainers)
```

## Related repos

- **first-rag-system** — RAG HTTP API (`/moderate`)
- **Moderation-Tool-Universal** — moderation API + Bad Words + RAG client

## Preview extension web guides locally

To sync Markdown → HTML and open the same `/extension/...` pages as production on the Universal Vite dev server (no deploy), see **[docs/DEV_WEB_DOCS.md](./docs/DEV_WEB_DOCS.md)**.

Hyperlink rendering (Reason / Breakdown) is vendored from Universal — after changing `utils/linkify.js` there, run **`npm run sync:linkify`** and see **[docs/VENDORED_FROM_UNIVERSAL.md](./docs/VENDORED_FROM_UNIVERSAL.md)**.
