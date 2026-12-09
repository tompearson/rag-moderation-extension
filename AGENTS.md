# Agents & maintainers — RAG Moderation Assistant

Short index for humans and coding agents working in **this repo** (`rag-moderation-extension`). Deeper detail lives in `docs/` and `.cursor/rules/` (Cursor applies those rules automatically in this workspace).

## Repo role

Chrome MV3 **side panel** extension: Nextdoor moderation UI, Options, shared-pool / BYOK Gemini, calls **Community Moderation Tool (Universal)** API. Public guides and sideload ZIP are served from **Moderation-Tool-Universal** on `airesearchdog.net`, not from extension `git push` alone.

## Sibling projects (default paths)

| Project | Typical path | Use |
|--------|--------------|-----|
| This extension | `~/Projects/rag-moderation-extension` | `npm test`, package, load unpacked |
| Universal API/UI | `../community-moderation-tool/Moderation-Tool-Universal` | `npm run dev:server`, `npm run deploy:prod` |
| RAG service | `../first-rag-system` | `uvicorn` on `:8000` |

Override with `DEV_RAG_DIR` / `DEV_UNIVERSAL_DIR`. **Local dev API:** Options → profile **Local dev** → `http://127.0.0.1:3001`. Production → `https://www.airesearchdog.net`.

## Commands (run from this repo)

```bash
npm test                    # required before release-style commits
npm run dev                 # RAG :8000 + Universal :3001 (stops prior listeners)
npm run dev:full            # adds docs/guide preview :3000
npm run docs:dev:serve      # guide preview only (:3000)
npm run package:store       # dist ZIP + latest-release.json + sync HTML into Universal public/
npm run publish:latest-sideload   # package + sync guides + Universal deploy:prod
npm run verify:store-zip
```

### “Build the ZIP” — two different goals (agents must clarify)

| Goal | Command | Where the file lives |
|------|---------|----------------------|
| **Chrome Web Store upload** | `npm run package:store` | Upload **`dist/rag-moderation-assistant.zip`** — **not** under `docs/data/` (`docs/data/latest-release.json` is version + SHA only) |
| **Public sideload on airesearchdog.net** | `npm run publish:latest-sideload` | Same ZIP built locally, then served from Universal after `deploy:prod` — [get-latest-extension](https://www.airesearchdog.net/extension/get-latest-extension) |

If the user says **build the ZIP** without saying which, **ask**: Web Store only, sideload/deploy, or both. Rule: [.cursor/rules/build-zip-disambiguation.mdc](.cursor/rules/build-zip-disambiguation.mdc).

Load unpacked extension: Chrome/Edge → **this folder** (repo root).

### Unpacked dev load — always tell the user

Whenever you change extension code, give **Chrome reload / test** steps, or explain how to try the build, **always include the unpacked dev load folder** in your reply (do not assume the user remembers which path is loaded):

| Build | Folder |
|-------|--------|
| **Dev (default)** | **Repo root** — directory that contains top-level `manifest.json` (on Tom’s machine: `c:\Users\Tom\Cursor\MyApps\rag-moderation-extension`) |
| Store-shaped QA only | `dist/store/` inside this repo **after** `npm run package:store` — not for day-to-day dev |

Example: **Unpacked dev load:** `c:\Users\Tom\Cursor\MyApps\rag-moderation-extension` → `chrome://extensions` → **Reload** → close and reopen the side panel.

### Shared-pool trial counter — always show the Console code

Whenever you tell the user to **set trial over**, **reset the trial**, change **`sharedPoolModerationsUsed`**, or similar (in prose **or** in test/repro steps), **always include the exact copy-paste Console lines** in the same message. Do not refer to the counter only in words (e.g. “set to 5”) without the code block.

Run from extension DevTools: **Options** tab → **F12** → **Console**, or edit **Application → Extension storage → Local** — full steps in [docs/SHARED_POOL_CONSOLE_DEBUG.md](docs/SHARED_POOL_CONSOLE_DEBUG.md).

**Read:**

```javascript
(await chrome.storage.local.get('sharedPoolModerationsUsed')).sharedPoolModerationsUsed
```

**Full trial (5 moderations left):**

```javascript
await chrome.storage.local.set({ sharedPoolModerationsUsed: 0 })
```

**Trial over:**

```javascript
await chrome.storage.local.set({ sharedPoolModerationsUsed: 5 })
```

**One moderation left:**

```javascript
await chrome.storage.local.set({ sharedPoolModerationsUsed: 4 })
```

(`set` resolves to `undefined` = success.) Reopen the side panel after changes. Use **no BYOK key** when testing shared-pool UI.

## Release & Web Store

- **Overview:** [docs/EXTENSION_BUILD_AND_RELEASE_OVERVIEW.md](docs/EXTENSION_BUILD_AND_RELEASE_OVERVIEW.md)
- **Release steps:** [docs/RELEASE.md](docs/RELEASE.md)
- **Chrome Web Store checklist:** [docs/STORE_CHECKLIST.md](docs/STORE_CHECKLIST.md)
- **Store review paste (every ZIP upload):** [docs/STORE_DASHBOARD_PASTE.txt](docs/STORE_DASHBOARD_PASTE.txt) — privacy justifications, single purpose, and the long listing description. Keep this file. Update it when those answers change, before the next dashboard upload.
- **Sideload download page:** [get-latest-extension](https://www.airesearchdog.net/extension/get-latest-extension) — SHA256 must match `docs/data/latest-release.json` after `package:store` + deploy.
- **Chrome Web Store publisher dashboard:** https://chrome.google.com/webstore/devconsole/bb82e6dd-78ee-44d3-8bcf-c04973e46d5c (also in [STORE_DASHBOARD_PASTE.txt](docs/STORE_DASHBOARD_PASTE.txt)).
- **Store publisher:** [info@airesearchdog.net](mailto:info@airesearchdog.net) · **Support dashboard (Google Group):** [research-dog-publishers](https://groups.google.com/g/research-dog-publishers) — see [STORE_CHECKLIST.md](docs/STORE_CHECKLIST.md#chrome-web-store-publisher--item), [CONTACT_EXTENSION.md](docs/CONTACT_EXTENSION.md).

When packaging for users: commit pending work → align manifests with the next tag → `npm test` → `npm run package:store` → commit `docs/data/latest-release.json` (+ manifest bumps if needed) → tag `vX.Y.Z` on that commit → deploy sideload (`npm run publish:latest-sideload` unless local-only). **Git tag `vX.Y.Z`**, **`packaging/manifest.store.json`**, and dev **`manifest.json`** must all use the same **`X.Y.Z`**. Do **not** treat extension `git push` alone as updating the public ZIP.

### Versioning after v0.2.19

**Released:** tag `v0.2.19`; store package **0.2.20** built for Web Store upload. **Day-to-day work** is toward **0.2.21**. Commit subjects should say so (`v0.2.21: …`). Before **`package:store`** or a new tag — including when Tom says **make a zip** / **build the ZIP** — **ask Tom** in one step: manifest bump?, ship target (store / sideload / both / local only), version number. Tom usually won’t say “bump”; you ask so you decide together. **Commit uncommitted release work before packaging.** See [.cursor/rules/version-next-release.mdc](.cursor/rules/version-next-release.mdc) and [.cursor/rules/build-zip-disambiguation.mdc](.cursor/rules/build-zip-disambiguation.mdc).

## Cursor rules (in repo)

- [.cursor/rules/working-directories.mdc](.cursor/rules/working-directories.mdc) — which directory for each command
- [.cursor/rules/store-zip-sideload-docs.mdc](.cursor/rules/store-zip-sideload-docs.mdc) — ZIP → production docs pipeline
- [.cursor/rules/build-zip-disambiguation.mdc](.cursor/rules/build-zip-disambiguation.mdc) — ask Web Store vs sideload when user says “build the ZIP”

## What not to commit

- Secrets (`.env`, API keys, `*.pem`)
- `dist/`, `node_modules/` (gitignored)
- Chat transcripts or Cursor **agent stores** (machine-local under `~/.cursor/`, `~/.local/state/cursor/`)

## Code conventions

- Small, focused diffs; match existing patterns in touched files
- Side panel: `sidepanel/`; Options: `options/`; shared logic: `lib/`
- Add or extend `scripts/test-*.mjs` only when behavior is non-trivial; wire into `npm test` in `package.json`