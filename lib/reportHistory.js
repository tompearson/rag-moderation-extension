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

const HISTORY_MODERATION_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * @param {string | null | undefined} url
 * @returns {string}
 */
export function parseModerationIdFromViewUrl(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    const u = new URL(url);
    const id = u.searchParams.get('id');
    return id?.trim() || '';
  } catch {
    const m = /[?&]id=([^&]+)/i.exec(url);
    return m ? decodeURIComponent(m[1]).trim() : '';
  }
}

/**
 * @param {ReportHistoryEntry | null | undefined} entry
 * @returns {string}
 */
export function resolveReportHistoryModerationId(entry) {
  if (!entry || typeof entry !== 'object') return '';
  const direct =
    typeof entry.moderationHistoryId === 'string' ? entry.moderationHistoryId.trim() : '';
  if (direct) return direct;
  const entryId = typeof entry.id === 'string' ? entry.id.trim() : '';
  if (entryId && HISTORY_MODERATION_ID_RE.test(entryId)) return entryId;
  return parseModerationIdFromViewUrl(entry.url);
}

/**
 * @param {ReportHistoryEntry[]} entries
 * @returns {Array<{ moderationHistoryId: string | null; viewUrl: string; decision: string; savedAt: number }>}
 */
export function buildHistoryEmailPayloadItems(entries) {
  if (!Array.isArray(entries)) return [];
  /** @type {Array<{ moderationHistoryId: string | null; viewUrl: string; decision: string; savedAt: number }>} */
  const out = [];
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const viewUrl = typeof entry.url === 'string' ? entry.url.trim() : '';
    const moderationHistoryId = resolveReportHistoryModerationId(entry) || null;
    if (!viewUrl && !moderationHistoryId) continue;
    out.push({
      moderationHistoryId,
      viewUrl,
      decision: typeof entry.decision === 'string' ? entry.decision : 'Unknown',
      savedAt: typeof entry.savedAt === 'number' && Number.isFinite(entry.savedAt) ? entry.savedAt : 0,
    });
    if (out.length >= REPORT_HISTORY_MAX_ITEMS) break;
  }
  return out;
}

/**
 * @param {ReportHistoryEntry[]} entries
 * @returns {string[]}
 */
export function moderationIdsFromReportHistory(entries) {
  const seen = new Set();
  /** @type {string[]} */
  const out = [];
  for (const item of buildHistoryEmailPayloadItems(entries)) {
    const id = item.moderationHistoryId || parseModerationIdFromViewUrl(item.viewUrl);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/**
 * @param {ReportHistoryEntry[]} entries
 * @returns {boolean}
 */
export function reportHistoryHasEmailableReports(entries) {
  return buildHistoryEmailPayloadItems(entries).length > 0;
}