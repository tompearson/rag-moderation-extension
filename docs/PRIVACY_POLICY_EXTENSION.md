# Privacy Policy — RAG Moderation Assistant (Chrome / Edge extension)

**Last updated:** November 17, 2026  
**Operator:** airesearchdog (“we,” “us”)  
**Contact:** [admin@airesearchdog.net](mailto:admin@airesearchdog.net) (privacy). Other addresses: [Contact page](https://www.airesearchdog.net/extension/contact).  

## On this page {#toc}

- [Summary](#summary)
- [Who this is for](#who-this-is-for)
- [Costs, quotas, and your Gemini key](#costs-quotas-and-your-gemini-key)
- [Information the extension processes](#information-the-extension-processes)
- [What stays on your device](#what-stays-on-your-device)
- [What is sent to servers](#what-is-sent-to-servers)
- [Access to web pages](#access-to-web-pages)
- [Clipboard](#clipboard)
- [Children](#children)
- [Security](#security)
- [Your choices](#your-choices)
- [Changes](#changes)
- [Related guides](#related)
- [Contact](#contact)

---

## Summary

This extension helps **community moderators** analyze text they choose to submit. It does **not** sell your data or run advertising analytics inside the extension. When you run **Moderate**, that text is sent over HTTPS to **airesearchdog’s moderation service**. Optional features may store a **report email** or **Google Gemini API key** on your device.

## Who this is for

The extension is intended for **moderators and administrators**, not for general consumer browsing. You should only moderate content you are allowed to handle under your platform’s rules and applicable law.

## Costs, quotas, and your Gemini key

**Free moderations in the extension (your key off).** When **Your key · Off**, airesearchdog currently provides **up to 5 moderations** per install using shared AI capacity at no charge from us. That allowance may change in a future update. After it is used, or if shared capacity is unavailable, you can add your own Gemini key or try again later when limits reset.

**Personal Gemini key (optional).** If you save your own Gemini API key in Options, **every** moderation uses **your** Google project until you **Remove key**. Each moderation and key check can **incur charges** if billing is enabled or if you go beyond what Google includes for free. For **free API keys** from Google AI Studio, applicable **usage limits, rate limits, and quotas** are those **Google publishes** for the Gemini API (including separate meters for different models and features). Google may change those limits at any time; see [Google AI Studio](https://aistudio.google.com/) and Google’s published [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) for the current rules—not airesearchdog’s.

**Switching modes.** Use **Remove key** in Options to return to the extension’s shared allowance. There is no “pause my key” while it remains saved.

## Information the extension processes

| Category | Examples | Where it goes |
|----------|----------|----------------|
| **Content you submit** | Text in “Content to moderate,” optional “Post context,” text from paste, clipboard (Paste button), page selection, or “Click on Text to Moderate” | Sent when you click **Moderate**; shown in the side panel until you clear it |
| **Moderation settings** | US state (“feed location”), analysis type (quick/detailed), bad-words pre-screen toggle, RAG provider choice, API environment (Production / Local dev / Custom) | Stored in **`chrome.storage.local`** on your device |
| **Optional report email** | Email address for “Email report” | Stored locally; may be sent with moderation requests and when you email a report |
| **Optional Gemini API key (BYOK)** | Key you paste in Options | Stored locally in **`chrome.storage.local`**; sent to Google (validation) and sent with each moderation to airesearchdog’s API while a key remains saved |
| **Dev identifiers (Advanced)** | `moderatorId`, `deviceId` defaults or values you set | Stored locally; sent with each moderation request |
| **Feedback you choose to send** | Comment on “Review this report” | Sent to airesearchdog’s API with a random **`feedbackSessionId`** in **`chrome.storage.session`** (browser session, not synced across devices) |
| **Recent report history** | Up to **5** links to saved full reports (report URL/id, decision label, timestamp only — **not** post text) | **`chrome.storage.local`** until **Reset to clean state** (factory reset) wipes extension storage |
| **Short-lived session data** | Pending draft from context menu, active tab id for pick mode, **side panel workbench** (draft text, optional post context, last moderation result JSON, report-action context, duplicate-run fingerprint) | **`chrome.storage.session`**; cleared when you **close the side panel**, when the **browser session** ends, or when you click **Clear content** |
| **Invite a friend (Options)** | Friend’s email and optional personal note (up to 300 characters) | Sent **only when you tap Send invite** to airesearchdog’s API for one-time email delivery; **not** stored on your device |

The extension does **not** use `chrome.storage.sync`. It does **not** include third-party analytics or crash-reporting SDKs in the extension package.

## What stays on your device

Stored in **local extension storage** until you change or remove it (Options save as you configure them; nothing is uploaded unless you moderate, use report email, or send feedback):

- Feed location and onboarding flags  
- Environment profile and custom API origin (if set)  
- Gemini API key (if you save one; always used for moderations until removed)  
- Report email and related options  
- Timeout and other preferences  

**Backup settings** (Options) lets you download a JSON file of your saved preferences and import it later. That export is **user-initiated** (not automatic). The backup **does not include your Gemini API key** (you must enter the key again after restore if you use BYOK) or **report history** links. The file may still contain sensitive data such as your report email and feed location—store it like a private document and do not share it.

**Reset extension** (Options) wipes saved settings, sets profile to Production, and revokes optional host permissions you granted for API hosts. It does **not** reset the **shared-pool moderation count** for this install (still capped at 5 without your own key). It does **not** clear text already in an open side panel—you must use **Clear content** or close the panel.

## What is sent to servers

### 1. Moderation API

When you click **Moderate**, the extension sends HTTPS requests to **airesearchdog’s API**, including:

- The **content** and optional **post context** you entered  
- **Feed location** (US state)  
- Provider / analysis settings  
- **`moderatorId`** and **`deviceId`**  
- **`emailReport: true`** (so the service can associate a saved report when the server is configured to store moderations)  
- Optional **`reporterEmail`** if you saved one  
- Optional **`userApiKey`** when you have saved a Gemini key  

airesearchdog may **store** submitted content, decisions, and report metadata in databases and logs according to our service configuration and policies. Saved reports may receive a **`moderationHistoryId`**, which enables **Open full report**, **Email report**, and **Review this report** in the extension.

If you set a **Custom** API origin in Options (for local development or another deployment), your data is sent to **that** server instead; airesearchdog does not control third-party deployments.

### 2. Report and feedback actions (only when you use them)

- **Email report:** sends report id and recipient email to airesearchdog’s API; the service then sends the report **to the address you saved** (any domain you choose).  
- **Review this report:** sends your comment, report id, session id, and optional reporter email to airesearchdog’s API; you may receive a short acknowledgement at that reporter email.
- **Email my reports (trial complete):** when your free shared-pool trial ends, you may choose to receive a thank-you email with links to up to **5** saved moderation reports from your **report history** (report ids and your email address are sent to airesearchdog’s API; the service emails links only, not a re-moderation). That email also notes that **💬 Discuss this report** on each linked web page remains available **at no charge** after the trial.

The extension uses **HTTPS only** for the moderation API—it does **not** accept post content by SMTP. **Email report** sends a copy to the **report email you saved** in the extension (any address you choose).

### 3. Google Gemini (optional)

If you save a Gemini key, the extension may call **`generativelanguage.googleapis.com`** directly from your browser to **validate** the key (minimal test requests; optional RAG-style embed/chat probes). While a key is saved, it is also sent with each moderation to airesearchdog’s API so Google can process embed/chat for that request. Extension BYOK keys are **not** stored in the separate web app’s moderator database. Google’s use of data is governed by [Google’s policies](https://policies.google.com/privacy) and your Google Cloud / AI Studio terms.

When **no** Gemini key is saved, moderations use the **shared pool** described under [Costs, quotas, and your Gemini key](#costs-quotas-and-your-gemini-key). Content still goes to airesearchdog’s API and may be processed by Google on the server side.

### 3b. Google reCAPTCHA (shared pool only)

When you use the **shared pool** (no saved Gemini key), the extension may load a small **hidden page** on **airesearchdog.net** that runs **Google reCAPTCHA v3** to request a one-time verification token **each time** you click **Moderate**. That token is sent with the moderation request. Google may collect device and interaction signals per [Google’s Privacy Policy](https://policies.google.com/privacy) and [Terms](https://policies.google.com/terms). reCAPTCHA is **not** used when you moderate with your own saved Gemini key (BYOK).

**Chrome Web Store User Data Policy (Limited Use).** Where the extension receives information through Google APIs (for example Gemini key validation in BYOK mode or signals processed through reCAPTCHA), our use of that information adheres to the [Chrome Web Store Developer Program Policies](https://developer.chrome.com/docs/webstore/program-policies), including the [Limited Use](https://developer.chrome.com/docs/webstore/program-policies/policies#limited-use) requirements. We use such data only to provide or improve the extension’s disclosed moderation features, not to sell it, serve unrelated ads, or transfer it for purposes unrelated to that single purpose.

### 4. Contact and invite (only when you use them)

- **Contact** (side panel or Options): when you send a message, the text and optional reply email go to airesearchdog’s API so we can email **help@** / respond; not stored in extension local storage beyond what you already saved (e.g. report email).
- **Invite a friend** (Options): when you send an invite, your friend’s email and optional personal note go to airesearchdog’s API so we can email them a one-time invitation (install/how-to links and a sample screenshot); we do **not** save those fields on your device.

### 5. Help links

The side panel and Options may open **help pages** we host (for example, how to get a Gemini key or install the extension). Opening those pages does not by itself send moderation content.

## Access to web pages

The extension **does not** read entire pages in the background.

- **`activeTab` / `scripting`:** Used only when **you** use **Click on Text to Moderate** or similar capture on the **current tab**, to read the text you click or drag-select.  
- **Context menu:** “Send selection to RAG Moderation” sends **only the selected text** into the side panel draft.  
- **Optional host permissions** (`http(s)://…`): Requested when needed so capture or API calls can reach the tab origin or your chosen API host. You can deny or revoke them in the browser; some features will not work without the relevant permission.

We do **not** receive a continuous feed of your browsing history through this extension.

## Clipboard

The **Paste** button (and clipboard permission) reads the clipboard **only when you click Paste**, to fill the content field. We do not read the clipboard otherwise.

## Children

The extension is not directed at children under 13 (or the age required in your jurisdiction). Moderation tools are intended for adult moderators.

## Security

Data in transit uses **HTTPS** where supported. Keys and settings rely on **your operating system and browser profile** security. Anyone with access to your logged-in user account on the device could read extension storage.

## Your choices

- Do not install or use the extension if you do not agree.  
- Avoid pasting content you are not authorized to process.  
- Turn off BYOK or **Remove key** / **Reset extension** to clear local secrets.  
- Use **Clear content** to remove draft text in the panel.  
- Revoke host permissions in Chrome/Edge extension settings.

## Changes

We may update this policy when the extension or API behavior changes. We will post the new date at the top and, where required, notify users through the store listing or extension update notes.

## Related guides {#related}

| Guide | When to use it |
|------|----------------|
| [Install RAG Moderation Assistant in Chrome](https://www.airesearchdog.net/extension/install-chrome-extension) | Web Store install and pin |
| [How to moderate user posts](https://www.airesearchdog.net/extension/how-to-moderate-user-posts) | Side panel workflow |
| [Get a Gemini API key](https://www.airesearchdog.net/extension/get-gemini-api-key) | Optional BYOK |
| [Important — AI-generated analysis](https://www.airesearchdog.net/extension/important-ai-generated-analysis) | Read before acting on moderation suggestions |
| [Nextdoor Policy Compliance Matrix](https://www.airesearchdog.net/extension/nextdoor-policy-compliance-matrix) | Printable guidelines reference (PDF) |
| [Contact](https://www.airesearchdog.net/extension/contact) | **info@**, **help@**, and **admin@** — when to use each |

## Contact

Privacy questions: **[admin@airesearchdog.net](mailto:admin@airesearchdog.net)**. For more help see the **[Contact page](https://www.airesearchdog.net/extension/contact)**.
