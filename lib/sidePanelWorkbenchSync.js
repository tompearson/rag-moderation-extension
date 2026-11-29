import { SIDE_PANEL_PORT_NAME } from './sidePanelOptionsCompanion.js';
import {
  WORKBENCH_APPLY_MESSAGE,
  clearWorkbenchSession,
  parseWorkbenchRecord,
  readWorkbenchFromSession,
  workbenchRecordHasPayload,
} from './sidePanelWorkbench.js';

/** Same key as sidepanel `LAST_MODERATION_KEY_SESSION` — duplicate-run fingerprint. */
const LAST_SUCCESSFUL_MODERATION_KEY_SESSION = 'lastSuccessfulModerationKey';

/** @type {import('./sidePanelWorkbench.js').SidePanelWorkbenchRecord | null} */
let latestWorkbenchRecord = null;

/**
 * @param {import('./sidePanelWorkbench.js').SidePanelWorkbenchRecord | null} record
 */
export function rememberLatestWorkbenchRecord(record) {
  if (record && workbenchRecordHasPayload(record)) {
    latestWorkbenchRecord = record;
  }
}

/** User closed the side panel or chose Clear content — drop in-memory + session draft. */
export async function clearAllWorkbenchState() {
  latestWorkbenchRecord = null;
  try {
    await clearWorkbenchSession();
    await chrome.storage.session.remove(LAST_SUCCESSFUL_MODERATION_KEY_SESSION);
  } catch {
    /* ignore */
  }
}

/**
 * @returns {Promise<import('./sidePanelWorkbench.js').SidePanelWorkbenchRecord | null>}
 */
export async function resolveLatestWorkbenchRecord() {
  if (latestWorkbenchRecord && workbenchRecordHasPayload(latestWorkbenchRecord)) {
    return latestWorkbenchRecord;
  }
  const fromSession = await readWorkbenchFromSession();
  if (fromSession && workbenchRecordHasPayload(fromSession)) {
    latestWorkbenchRecord = fromSession;
    return fromSession;
  }
  return null;
}

/**
 * @param {chrome.runtime.Port} port
 */
async function pushWorkbenchToPort(port) {
  try {
    const record = await resolveLatestWorkbenchRecord();
    if (!record) return;
    port.postMessage({ type: WORKBENCH_APPLY_MESSAGE, record });
  } catch {
    /* ignore */
  }
}

/** Push saved workbench when a new side panel document connects (after Chrome reloads the panel). */
export function registerSidePanelWorkbenchPortPush() {
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== SIDE_PANEL_PORT_NAME) return;
    void pushWorkbenchToPort(port);
  });
}

/** Ask an open side panel to re-apply session workbench (same document). */
export async function broadcastWorkbenchApplyToPanel() {
  try {
    const record = await resolveLatestWorkbenchRecord();
    if (!record) return;
    await chrome.runtime.sendMessage({ type: WORKBENCH_APPLY_MESSAGE, record }).catch(() => {});
  } catch {
    /* panel closed */
  }
}

/**
 * @param {unknown} raw
 * @returns {boolean}
 */
export function isWorkbenchApplyMessage(raw) {
  return (
    typeof raw === 'object' &&
    raw !== null &&
    /** @type {{ type?: string }} */ (raw).type === WORKBENCH_APPLY_MESSAGE
  );
}

/**
 * @param {unknown} raw
 * @returns {import('./sidePanelWorkbench.js').SidePanelWorkbenchRecord | null}
 */
export function recordFromWorkbenchApplyMessage(raw) {
  if (!isWorkbenchApplyMessage(raw)) return null;
  return parseWorkbenchRecord(/** @type {{ record?: unknown }} */ (raw).record);
}