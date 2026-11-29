import {
  hasSavedReportForActions,
  normalizeModerationHistoryId,
  resolveReportViewUrl,
} from './reportViewUrl.js';

export const REPORT_HISTORY_STORAGE_KEY = 'reportHistoryV1';
export const REPORT_HISTORY_MAX_ITEMS = 5;

/**
 * @typedef {{
 *   id: string;
 *   moderationHistoryId: string | null;
 *   moderationReportUrl: string | null;
 *   apiOrigin: string | null;
 *   url: string;
 *   decision: string;
 *   savedAt: number;
 * }} ReportHistoryEntry
 */

/**
 * @param {string | null | undefined} url
 * @returns {boolean}
 */
export function isHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * @param {string} url
 * @returns {string}
 */
export function stripCacheBusterFromUrl(url) {
  try {
    const u = new URL(url);
    u.searchParams.delete('_t');
    return u.href;
  } catch {
    return url;
  }
}

/**
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeDecisionLabel(value) {
  const d = typeof value === 'string' ? value.trim() : '';
  if (!d) return 'Unknown';
  const lower = d.toLowerCase();
  if (lower === 'keep' || lower === 'remove' || lower === 'maybe') {
    return d.charAt(0).toUpperCase() + d.slice(1).toLowerCase();
  }
  return d.length > 24 ? `${d.slice(0, 24)}…` : d;
}

/**
 * @param {{
 *   result: Record<string, unknown>;
 *   apiOrigin: string | null | undefined;
 *   savedAt?: number;
 * }} opts
 * @returns {ReportHistoryEntry | null}
 */
export function buildReportHistoryEntry(opts) {
  const result = opts.result;
  if (!hasSavedReportForActions(result)) return null;

  const moderationHistoryId = normalizeModerationHistoryId(result.moderationHistoryId);
  const moderationReportUrl =
    typeof result.moderationReportUrl === 'string' ? result.moderationReportUrl.trim() : null;
  const apiOrigin = typeof opts.apiOrigin === 'string' ? opts.apiOrigin.trim() : null;

  const viewUrl = resolveReportViewUrl({
    apiOrigin,
    moderationHistoryId,
    moderationReportUrl,
  });
  if (!viewUrl || !isHttpUrl(viewUrl)) return null;

  const url = stripCacheBusterFromUrl(viewUrl);
  const id = moderationHistoryId || url;
  const savedAt =
    typeof opts.savedAt === 'number' && Number.isFinite(opts.savedAt) ? opts.savedAt : Date.now();

  return {
    id,
    moderationHistoryId,
    moderationReportUrl,
    apiOrigin,
    url,
    decision: normalizeDecisionLabel(result.decision),
    savedAt,
  };
}

/**
 * @param {ReportHistoryEntry[]} list
 * @param {ReportHistoryEntry} entry
 * @param {number} [max]
 * @returns {ReportHistoryEntry[]}
 */
export function addReportHistoryEntry(list, entry, max = REPORT_HISTORY_MAX_ITEMS) {
  const filtered = (Array.isArray(list) ? list : []).filter(
    (item) => item && item.id !== entry.id && item.url !== entry.url,
  );
  return [entry, ...filtered].slice(0, max);
}

/**
 * @param {unknown} raw
 * @returns {ReportHistoryEntry[]}
 */
export function parseReportHistoryList(raw) {
  if (!Array.isArray(raw)) return [];
  /** @type {ReportHistoryEntry[]} */
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = /** @type {Record<string, unknown>} */ (item);
    const url = typeof r.url === 'string' ? r.url.trim() : '';
    if (!isHttpUrl(url)) continue;
    const id = typeof r.id === 'string' && r.id.trim() ? r.id.trim() : url;
    const savedAt = typeof r.savedAt === 'number' && Number.isFinite(r.savedAt) ? r.savedAt : 0;
    out.push({
      id,
      moderationHistoryId:
        typeof r.moderationHistoryId === 'string' ? r.moderationHistoryId : null,
      moderationReportUrl:
        typeof r.moderationReportUrl === 'string' ? r.moderationReportUrl : null,
      apiOrigin: typeof r.apiOrigin === 'string' ? r.apiOrigin : null,
      url,
      decision: normalizeDecisionLabel(r.decision),
      savedAt,
    });
    if (out.length >= REPORT_HISTORY_MAX_ITEMS) break;
  }
  return out;
}

/**
 * @param {ReportHistoryEntry} entry
 * @param {number} [nowMs]
 * @returns {string}
 */
export function formatReportHistoryOptionLabel(entry, nowMs = Date.now()) {
  const ts = entry.savedAt > 0 ? entry.savedAt : nowMs;
  const d = new Date(ts);
  const datePart = Number.isNaN(d.getTime())
    ? 'Unknown time'
    : d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
  return `${datePart} · ${entry.decision}`;
}

/**
 * @param {ReportHistoryEntry} entry
 * @returns {string | null}
 */
export function resolveHistoryEntryOpenUrl(entry) {
  const fresh = resolveReportViewUrl({
    apiOrigin: entry.apiOrigin,
    moderationHistoryId: entry.moderationHistoryId,
    moderationReportUrl: entry.moderationReportUrl,
  });
  if (fresh && isHttpUrl(fresh)) return fresh;
  if (isHttpUrl(entry.url)) {
    try {
      const u = new URL(entry.url);
      u.searchParams.set('_t', String(Date.now()));
      return u.href;
    } catch {
      return entry.url;
    }
  }
  return null;
}

/**
 * @returns {Promise<ReportHistoryEntry[]>}
 */
export async function loadReportHistory() {
  const stored = await chrome.storage.local.get(REPORT_HISTORY_STORAGE_KEY);
  return parseReportHistoryList(stored[REPORT_HISTORY_STORAGE_KEY]);
}

/**
 * @param {{ result: Record<string, unknown>; apiOrigin?: string | null; savedAt?: number }} opts
 * @returns {Promise<ReportHistoryEntry[] | null>}
 */
export async function recordReportHistoryEntry(opts) {
  const entry = buildReportHistoryEntry(opts);
  if (!entry) return null;
  const existing = await loadReportHistory();
  const next = addReportHistoryEntry(existing, entry);
  await chrome.storage.local.set({ [REPORT_HISTORY_STORAGE_KEY]: next });
  return next;
}

/**
 * @returns {Promise<void>}
 */
export async function clearReportHistory() {
  await chrome.storage.local.remove(REPORT_HISTORY_STORAGE_KEY);
}