import {
  isReadablePageUrl,
  MODERATION_TARGET_TAB_SESSION_KEY,
  AUTO_NAV_WATCH_TAB_SESSION_KEY,
} from './pageAccess.js';

/** Default feed URL (matches public how-to guides). */
export const NEXTDOOR_NEWS_FEED_URL = 'https://nextdoor.com/news_feed/';
export const NEXTDOOR_MODERATION_FEED_URL = 'https://nextdoor.com/moderation_feed/';

/**
 * @param {string | undefined} url
 * @returns {boolean}
 */
export function isNextdoorHost(url) {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'nextdoor.com' || host.endsWith('.nextdoor.com');
  } catch {
    return false;
  }
}

/**
 * @param {string | undefined} url
 * @returns {boolean}
 */
export function isNextdoorNewsFeedUrl(url) {
  if (!url || !isNextdoorHost(url)) return false;
  try {
    const path = new URL(url).pathname.replace(/\/+$/, '') || '/';
    return path === '/news_feed';
  } catch {
    return false;
  }
}

/**
 * Lead/moderation queue feed — keep this tab when Auto Nav runs (do not open news_feed).
 * @param {string | undefined} url
 * @returns {boolean}
 */
export function isNextdoorModerationFeedUrl(url) {
  if (!url || !isNextdoorHost(url)) return false;
  try {
    const path = new URL(url).pathname.replace(/\/+$/, '') || '/';
    return path === '/moderation_feed';
  } catch {
    return false;
  }
}

/**
 * Active tab URLs where Auto Nav should pin the watch tab and not open news_feed.
 * @param {string | undefined} url
 * @returns {boolean}
 */
export function isNextdoorAutoNavHomeTabUrl(url) {
  return isNextdoorNewsFeedUrl(url) || isNextdoorModerationFeedUrl(url);
}

/**
 * Whether the tab should navigate to the neighborhood news feed when Auto Nav runs.
 * @param {string | undefined} url
 * @returns {boolean}
 */
export function shouldNavigateTabToNewsFeed(url) {
  if (!isReadablePageUrl(url)) return false;
  if (isNextdoorAutoNavHomeTabUrl(url)) return false;
  return true;
}

/**
 * @deprecated Use {@link shouldNavigateTabToNewsFeed}
 * @param {string | undefined} url
 * @returns {boolean}
 */
export function shouldAutoOpenNextdoorNewsFeed(url) {
  return shouldNavigateTabToNewsFeed(url) && !isNextdoorHost(url);
}

/**
 * If the news feed (or the moderation feed on the active tab) is already open, do not load it again.
 * @param {Array<{ id?: number; url?: string; active?: boolean; windowId?: number }>} tabs
 * @param {number | undefined} [currentWindowId]
 * @returns {{ kind: 'already'; tabId: number; windowId?: number } | { kind: 'create' }}
 */
export function pickNewsFeedOpenPlan(tabs, currentWindowId) {
  const inWindow =
    currentWindowId == null
      ? tabs
      : tabs.filter((t) => t.windowId == null || t.windowId === currentWindowId);
  const active = inWindow.find((t) => t.active);
  if (active?.id != null && isNextdoorAutoNavHomeTabUrl(active.url)) {
    return { kind: 'already', tabId: active.id, windowId: active.windowId };
  }
  const newsHere = inWindow.find((t) => t.id != null && isNextdoorNewsFeedUrl(t.url));
  if (newsHere?.id != null) {
    return { kind: 'already', tabId: newsHere.id, windowId: newsHere.windowId };
  }
  const newsElsewhere = tabs.find(
    (t) => t.id != null && t.windowId !== currentWindowId && isNextdoorNewsFeedUrl(t.url),
  );
  if (newsElsewhere?.id != null) {
    return { kind: 'already', tabId: newsElsewhere.id, windowId: newsElsewhere.windowId };
  }
  return { kind: 'create' };
}

/**
 * Open news feed without reusing the user's current tab URL (e.g. Gmail).
 * Reuses a tab that is already on the news feed and does not load that URL again.
 * @returns {Promise<{ kind: 'already' | 'create'; tabId?: number; windowId?: number }>}
 */
async function resolveNewsFeedOpenPlan() {
  const win = await chrome.windows.getCurrent();
  const tabs = await chrome.tabs.query({});
  return pickNewsFeedOpenPlan(tabs, win.id);
}

/**
 * Focus an existing feed tab without changing its URL.
 * @param {{ tabId: number; windowId?: number }} plan
 */
async function focusExistingFeedTab(plan) {
  if (plan.windowId != null) {
    await chrome.windows.update(plan.windowId, { focused: true }).catch(() => {});
  }
  await chrome.tabs.update(plan.tabId, { active: true });
  await pinAutoNavTabs(plan.tabId);
}

async function pinAutoNavTabs(tabId) {
  await chrome.storage.session.set({
    [MODERATION_TARGET_TAB_SESSION_KEY]: tabId,
    [AUTO_NAV_WATCH_TAB_SESSION_KEY]: tabId,
  });
}

/**
 * Navigate the Auto Nav watch tab to the lead moderation queue.
 * @param {number} tabId
 */
export async function navigateWatchTabToModerationFeed(tabId) {
  await chrome.tabs.update(tabId, { url: NEXTDOOR_MODERATION_FEED_URL, active: true });
  await pinAutoNavTabs(tabId);
}

/**
 * Open a new Nextdoor news feed tab (or keep the current tab when it is already the feed).
 * @param {{ enabled?: boolean; force?: boolean }} [opts]
 * @returns {Promise<{ navigated: boolean; tabId?: number }>}
 */
export async function openNextdoorNewsFeedForModeration(opts = {}) {
  const { enabled = true, force = false } = opts;
  const plan = await resolveNewsFeedOpenPlan();

  if (!enabled && !force) {
    if (plan.kind === 'already' && plan.tabId != null) {
      await pinAutoNavTabs(plan.tabId);
      return { navigated: false, tabId: plan.tabId };
    }
    return { navigated: false };
  }

  if (plan.kind === 'already' && plan.tabId != null) {
    await focusExistingFeedTab(plan);
    return { navigated: false, tabId: plan.tabId };
  }

  const tab = await chrome.tabs.create({ url: NEXTDOOR_NEWS_FEED_URL, active: true });
  if (tab.id != null) {
    await pinAutoNavTabs(tab.id);
  }
  return { navigated: true, tabId: tab.id };
}