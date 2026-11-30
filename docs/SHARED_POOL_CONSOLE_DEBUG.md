# Shared-pool trial counter — dev / QA

**Audience:** unpacked developers and sideload testers only. End users should not edit storage.

The extension stores how many **successful shared-pool** moderations you have used on this install in **`chrome.storage.local`**, key **`sharedPoolModerationsUsed`**.

| Value | Meaning |
|-------|---------|
| `0` | Full trial — **5** shared-pool moderations left |
| `1`–`4` | Partially used — see side panel badge **(N/5 left)** when no BYOK key is saved |
| `5` | Trial over — same as after the 5th successful shared-pool moderate (no BYOK) |

The app clamps values to **0–5** when it reads the key (`lib/sharedPoolQuota.js`). **Factory reset** in Options does **not** reset this counter. With a **saved Gemini key (BYOK)**, moderations use your key and the counter does not increase; trial-over UI still depends on the stored count when you remove the key.

Use **no saved BYOK key** when testing shared-pool limits, trial-end popup, and **Email my reports**.

---

## Where the data lives

- **API:** [Chrome `storage.local`](https://developer.chrome.com/docs/extensions/reference/api/storage#property-local) for this extension only (not normal site Local Storage).
- **DevTools label:** **Application** → **Extension storage** → **Local** (while inspecting an extension page such as **Options**).

---

## Method 1 — Console (copy-paste)

1. Open extension **Options** (right-click toolbar icon → **Options**, or from `chrome://extensions`).
2. **F12** → **Console**.
3. Run read/set lines below.
4. Close and reopen the **side panel** if the badge or trial modal does not refresh.

**Read:**

```javascript
(await chrome.storage.local.get('sharedPoolModerationsUsed')).sharedPoolModerationsUsed
```

**Full trial (5 left):**

```javascript
await chrome.storage.local.set({ sharedPoolModerationsUsed: 0 })
```

**One moderation left:**

```javascript
await chrome.storage.local.set({ sharedPoolModerationsUsed: 4 })
```

**Trial over:**

```javascript
await chrome.storage.local.set({ sharedPoolModerationsUsed: 5 })
```

`await chrome.storage.local.set(...)` resolving to **`undefined`** means the write succeeded.

---

## Method 2 — Extension storage (Local) in DevTools

1. Open extension **Options**.
2. **F12** → **Application** (Chrome) or **Storage** (some builds).
3. In the left tree, open **Extension storage** → **Local** → select this extension’s `chrome-extension://…` entry if more than one is listed.
4. Find **`sharedPoolModerationsUsed`** in the key list.
5. Double-click the value (or use the edit control) and set a number **0–5**.
6. Refresh or reopen the **side panel** to pick up UI changes.

If the key is missing, add it as **`sharedPoolModerationsUsed`** with value **`0`** (treated as a number in storage).

---

## Quick checks after changing the counter

| Check | Expected when `5` and no BYOK |
|-------|-----------------------------|
| Side panel badge | Limit reached / no moderations left |
| **Moderate** | Disabled or blocked for shared pool |
| **Paste** | **Email my reports** (if report history has emailable items) |
| Panel reopen | **Your free trial is complete** modal (when history + location confirmed) |

See [HOW_TO_TEST_RAG_MODERATION_EXTENSION.md](./HOW_TO_TEST_RAG_MODERATION_EXTENSION.md) sections **G** and **J** for full trial-end checklists.

---

## Unpacked dev load

Reload after code changes: repo root (folder with `manifest.json`), e.g. `c:\Users\Tom\Cursor\MyApps\rag-moderation-extension` → `chrome://extensions` → **Reload**.