/**
 * Session persistence for side panel draft + last moderation result (until browser session ends).
 */

export const SIDE_PANEL_WORKBENCH_SESSION_KEY = 'sidePanelWorkbenchV1';

/** Service worker asks the live panel to persist before tab focus changes (panel may reload). */
export const WORKBENCH_FLUSH_NOW_MESSAGE = 'WORKBENCH_FLUSH_NOW';

/** Panel mirrors draft to the service worker (survives panel document teardown). */
export const WORKBENCH_UPDATE_MESSAGE = 'WORKBENCH_UPDATE';

/** Service worker → panel (port or runtime message). */
export const WORKBENCH_APPLY_MESSAGE = 'WORKBENCH_APPLY';

export const WORKBENCH_SCHEMA_VERSION = 1;

/** @type {number} */
export const WORKBENCH_MAX_FIELD_CHARS = 32_000;

/** @type {number} */
export const WORKBENCH_MAX_RAG_SOURCES = 24;

/**
 * @typedef {{
 *   v: number;
 *   updatedAt: number;
 *   content: string;
 *   postContext: string;
 *   lastReportContext: {
 *     moderationHistoryId: string | null;
 *     moderationReportUrl: string | null;
 *     apiOrigin: string | null;
 *     provider: string | null;
 *     analysisType: string | null;
 *   };
 *   moderationResult: Record<string, unknown> | null;
 *   reportFlags: { reportEmailEnabled: boolean; reportOpenTabEnabled: boolean };
 *   lastSuccessfulModerationKey: string | null;
 * }} SidePanelWorkbenchRecord
 */

/**
 * @param {string | null | undefined} value
 * @param {number} [max]
 * @returns {string}
 */
export function capWorkbenchText(value, max = WORKBENCH_MAX_FIELD_CHARS) {
  const s = typeof value === 'string' ? value : '';
  if (s.length <= max) return s;
  return s.slice(0, max);
}

/**
 * Shallow copy moderation API result for session storage (trim bulky fields).
 * @param {Record<string, unknown> | null | undefined} result
 * @returns {Record<string, unknown> | null}
 */
export function cloneModerationResultForStorage(result) {
  if (!result || typeof result !== 'object') return null;
  const copy = { ...result };
  if (Array.isArray(copy.ragSources) && copy.ragSources.length > WORKBENCH_MAX_RAG_SOURCES) {
    copy.ragSources = copy.ragSources.slice(0, WORKBENCH_MAX_RAG_SOURCES);
  }
  return copy;
}

/**
 * @param {{
 *   content: string;
 *   postContext: string;
 *   lastReportContext: SidePanelWorkbenchRecord['lastReportContext'];
 *   moderationResult: Record<string, unknown> | null;
 *   reportFlags: SidePanelWorkbenchRecord['reportFlags'];
 *   lastSuccessfulModerationKey: string | null;
 * }} state
 * @returns {SidePanelWorkbenchRecord}
 */
export function buildWorkbenchRecord(state) {
  const lastReportContext = state.lastReportContext || {
    moderationHistoryId: null,
    moderationReportUrl: null,
    apiOrigin: null,
    provider: null,
    analysisType: null,
  };
  return {
    v: WORKBENCH_SCHEMA_VERSION,
    updatedAt: Date.now(),
    content: capWorkbenchText(state.content),
    postContext: capWorkbenchText(state.postContext),
    lastReportContext: {
      moderationHistoryId:
        typeof lastReportContext.moderationHistoryId === 'string'
          ? lastReportContext.moderationHistoryId
          : null,
      moderationReportUrl:
        typeof lastReportContext.moderationReportUrl === 'string'
          ? lastReportContext.moderationReportUrl
          : null,
      apiOrigin:
        typeof lastReportContext.apiOrigin === 'string' ? lastReportContext.apiOrigin : null,
      provider: typeof lastReportContext.provider === 'string' ? lastReportContext.provider : null,
      analysisType:
        typeof lastReportContext.analysisType === 'string' ? lastReportContext.analysisType : null,
    },
    moderationResult: cloneModerationResultForStorage(state.moderationResult),
    reportFlags: {
      reportEmailEnabled: !!state.reportFlags?.reportEmailEnabled,
      reportOpenTabEnabled: state.reportFlags?.reportOpenTabEnabled !== false,
    },
    lastSuccessfulModerationKey:
      typeof state.lastSuccessfulModerationKey === 'string'
        ? state.lastSuccessfulModerationKey
        : null,
  };
}

/**
 * @param {unknown} raw
 * @returns {SidePanelWorkbenchRecord | null}
 */
export function parseWorkbenchRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const r = /** @type {Record<string, unknown>} */ (raw);
  if (r.v !== WORKBENCH_SCHEMA_VERSION) return null;
  const flags = r.reportFlags;
  const reportFlags =
    flags && typeof flags === 'object'
      ? /** @type {{ reportEmailEnabled?: boolean; reportOpenTabEnabled?: boolean }} */ (flags)
      : {};
  const lrc = r.lastReportContext;
  const lastReportContext =
    lrc && typeof lrc === 'object'
      ? /** @type {SidePanelWorkbenchRecord['lastReportContext']} */ (lrc)
      : {
          moderationHistoryId: null,
          moderationReportUrl: null,
          apiOrigin: null,
          provider: null,
          analysisType: null,
        };
  let moderationResult = null;
  if (r.moderationResult && typeof r.moderationResult === 'object') {
    moderationResult = cloneModerationResultForStorage(
      /** @type {Record<string, unknown>} */ (r.moderationResult),
    );
  }
  return {
    v: WORKBENCH_SCHEMA_VERSION,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : 0,
    content: capWorkbenchText(typeof r.content === 'string' ? r.content : ''),
    postContext: capWorkbenchText(typeof r.postContext === 'string' ? r.postContext : ''),
    lastReportContext,
    moderationResult,
    reportFlags: {
      reportEmailEnabled: !!reportFlags.reportEmailEnabled,
      reportOpenTabEnabled: reportFlags.reportOpenTabEnabled !== false,
    },
    lastSuccessfulModerationKey:
      typeof r.lastSuccessfulModerationKey === 'string' ? r.lastSuccessfulModerationKey : null,
  };
}

/**
 * @param {SidePanelWorkbenchRecord} record
 * @returns {Promise<void>}
 */
export async function writeWorkbenchToSession(record) {
  await chrome.storage.session.set({ [SIDE_PANEL_WORKBENCH_SESSION_KEY]: record });
}

/**
 * @returns {Promise<SidePanelWorkbenchRecord | null>}
 */
export async function readWorkbenchFromSession() {
  const stored = await chrome.storage.session.get(SIDE_PANEL_WORKBENCH_SESSION_KEY);
  const raw = stored[SIDE_PANEL_WORKBENCH_SESSION_KEY];
  return parseWorkbenchRecord(raw);
}

/**
 * @returns {Promise<void>}
 */
export async function clearWorkbenchSession() {
  await chrome.storage.session.remove(SIDE_PANEL_WORKBENCH_SESSION_KEY);
}

/**
 * @param {(record: SidePanelWorkbenchRecord) => void | Promise<void>} fn
 * @param {number} [waitMs]
 */
/** Whether a record has any workbench payload worth storing. */
export function workbenchRecordHasPayload(record) {
  return Boolean(
    record.content.trim() ||
      record.postContext.trim() ||
      record.moderationResult,
  );
}

export function createDebouncedWorkbenchPersist(fn, waitMs = 400) {
  /** @type {ReturnType<typeof setTimeout> | null} */
  let timer = null;
  /** @type {SidePanelWorkbenchRecord | null} */
  let pending = null;

  const flush = async () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    const record = pending;
    pending = null;
    if (record) await fn(record);
  };

  return {
    /** @param {SidePanelWorkbenchRecord} record */
    schedule(record) {
      pending = record;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void fn(record);
        pending = null;
      }, waitMs);
    },
    flush,
  };
}