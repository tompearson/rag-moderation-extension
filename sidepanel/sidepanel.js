import {
  loadSettings,
  saveSettingsPatch,
  saveUserLocation,
  hasValidUserLocation,
  isFeedLocationConfirmed,
  shouldShowReportEmailPrompt,
} from '../lib/userSettings.js';
import { normalizeReportEmail, isValidReportEmail } from '../lib/validateReportEmail.js';
import {
  resolveReportViewUrl,
  hasSavedReportForActions,
  normalizeModerationHistoryId,
} from '../lib/reportViewUrl.js';
import {
  REPORT_HISTORY_STORAGE_KEY,
  loadReportHistory,
  parseReportHistoryList,
  recordReportHistoryEntry,
  formatReportHistoryOptionLabel,
  resolveHistoryEntryOpenUrl,
  moderationIdsFromReportHistory,
  reportHistoryHasEmailableReports,
  buildHistoryEmailPayloadItems,
} from '../lib/reportHistory.js';
import {
  isModerationFailureResult,
  moderationFailureStatusMessage,
  isGeminiQuotaOrBillingIssue,
  GOOGLE_AI_STUDIO_KEYS_URL,
  geminiQuotaResultsHintHtml,
  sanitizeModerationReason,
} from '../lib/moderationResult.js';
import {
  postShareReportEmail,
  postShareReportHistoryEmail,
} from '../lib/shareReportEmailClient.js';
import { fetchFeedbackExists, postSubmitFeedback } from '../lib/submitFeedbackClient.js';
import { getOrCreateFeedbackSessionId } from '../lib/feedbackSession.js';
import {
  DEFAULT_USER_LOCATION,
  canonicalUsState,
  resolveStoredUserLocation,
} from '../lib/usStates.js';
import { createStatePicker } from '../lib/statePicker.js';
import {
  resolveApiConfig,
  resolveSettingsApiConfig,
  apiOriginConfigurationErrorMessage,
  formatApiProfileUiLabel,
} from '../lib/envProfiles.js';
import {
  fetchRecaptchaTokenFromBridge,
  isRecaptchaBridgeFetchInFlight,
  warmupRecaptchaBridge,
} from '../lib/recaptchaBridge.js';
import {
  byokQuotaWithSharedPoolHint,
  hasSavedGeminiKey,
  isByokConfigured,
  isLikelyGeminiKeyAuthFailure,
  sharedPoolActiveStatusMessage,
  sharedPoolByokOffBadgeLabel,
  sharedPoolByokOffBadgeTitle,
  shouldShowSharedPoolStatusForModerationError,
  isSharedPoolModerationFailureResult,
  shouldClearByokWithoutKey,
  geminiKeyAuthFailureStatusMessage,
} from '../lib/geminiByok.js';
import {
  SHARED_POOL_STORAGE_KEY,
  SHARED_POOL_MODERATION_LIMIT,
  canUseSharedPoolForModeration,
  formatSharedPoolRemainingLabel,
  getSharedPoolModerationsUsed,
  getSharedPoolRemaining,
  isSharedPoolLimitExceededMessage,
  SHARED_POOL_TRIAL_GEMINI_GUIDE_URL,
  sharedPoolLimitExceededMessage,
  sharedPoolLimitExceededMessageBody,
  sharedPoolModerationBlockMessage,
} from '../lib/sharedPoolQuota.js';
import { GET_GEMINI_API_KEY_GUIDE_EXTENSION_URL } from '../lib/geminiKeyUserHelp.js';
import { isStoreBuild } from '../lib/buildConfig.js';
import { formatExtensionVersionLabel, getExtensionVersion } from '../lib/extensionVersion.js';
import { STORAGE_KEYS } from '../lib/userSettings.js';
import {
  isNextdoorNewsFeedUrl,
  navigateWatchTabToModerationFeed,
  openNextdoorNewsFeedForModeration,
} from '../lib/nextdoorFeedNav.js';
import { peekNextdoorModerationQueueCount } from '../lib/peekNextdoorModerationQueue.js';
import { ensureHostPermission } from '../lib/permissions.js';
import { postExtensionContact } from '../lib/extensionContactClient.js';
import { buildExtensionContactOptionsSnapshot } from '../lib/extensionContactSettingsSnapshot.js';
import {
  loadLastModerationContactContext,
  persistLastModerationContactContext,
  serializeLastModerationReportForContact,
} from '../lib/lastModerationContactContext.js';
import { openOptionsPage, toggleOptionsPage } from '../lib/optionsPage.js';
import { connectSidePanelLifecyclePort } from '../lib/sidePanelOptionsCompanion.js';
import { BYOK_CONTINUE_SHARED_POOL, EXTENSION_UI_SYNC } from '../lib/extensionUiSync.js';
import {
  PENDING_DRAFT_SESSION_KEY,
  consumePendingModerationDraft,
  peekPendingModerationDraft,
} from '../lib/pendingModerationDraft.js';
import { prepareTabCaptureFromSidePanel } from '../lib/prepareTabCapture.js';
import { DISMISS_STALE_PICK_MODES, tearDownPickModeOnTab } from '../lib/pickMode.js';
import {
  AUTO_MODERATE_DISMISSED_SESSION_KEY,
  AUTO_NAV_WATCH_TAB_SESSION_KEY,
  PENDING_AUTO_MODERATE_COUNT_SESSION_KEY,
  isReadablePageUrl,
} from '../lib/pageAccess.js';
import {
  MODERATION_QUEUE_COUNT_SESSION_KEY,
  MODERATION_QUEUE_PATH_SESSION_KEY,
  MODERATION_QUEUE_UPDATED_SESSION_KEY,
  moderationQueueCountFromSession,
} from '../lib/nextdoorModerationQueueSession.js';
import {
  isFocusedTabNextdoorInPanelWindow,
  NEXTDOOR_REQUIRED_MSG,
} from '../lib/moderationDomain.js';
import {
  buildWorkbenchRecord,
  createDebouncedWorkbenchPersist,
  readWorkbenchFromSession,
  writeWorkbenchToSession,
  workbenchRecordHasPayload,
  SIDE_PANEL_WORKBENCH_SESSION_KEY,
  WORKBENCH_FLUSH_NOW_MESSAGE,
  WORKBENCH_UPDATE_MESSAGE,
  WORKBENCH_APPLY_MESSAGE,
  parseWorkbenchRecord,
} from '../lib/sidePanelWorkbench.js';
import {
  clearAllWorkbenchState,
  recordFromWorkbenchApplyMessage,
} from '../lib/sidePanelWorkbenchSync.js';
import {
  getAutoBehaviorsTrialOfferSeen,
  markAutoBehaviorsTrialOfferSeen,
  shouldShowAutoBehaviorsTrialOffer,
} from '../lib/autoBehaviorsTrialOffer.js';
import {
  decisionClass,
  formatReportCategory,
  renderRagSourcesFoldHtml,
  renderGeminiAiDisclaimerAfterRagHtml,
  renderContextImpactHtml,
  escapeHtml,
} from '../lib/formatters.js';
import {
  moderationTextForDisplay,
  moderationTextToLinkedHtml,
  stripMarkdownLinksToPlainText,
} from '../lib/moderationLinkedHtml.js';

const trialEndedHistoryModal = document.getElementById('trial-ended-history-modal');
const trialEndedHistoryYes = document.getElementById('trial-ended-history-yes');
const trialEndedHistoryCancel = document.getElementById('trial-ended-history-cancel');
const trialEndedHistoryClose = document.getElementById('trial-ended-history-close');
const confirmHistoryEmailModal = document.getElementById('confirm-history-email-modal');
const confirmHistoryEmailModalDesc = document.getElementById('confirm-history-email-modal-desc');
const confirmHistoryEmailSend = document.getElementById('confirm-history-email-send');
const confirmHistoryEmailCancel = document.getElementById('confirm-history-email-cancel');
const confirmHistoryEmailClose = document.getElementById('confirm-history-email-close');
const nextdoorNavigateModal = document.getElementById('nextdoor-navigate-modal');
const nextdoorNavigateModalDesc = document.getElementById('nextdoor-navigate-modal-desc');
const nextdoorNavigateNow = document.getElementById('nextdoor-navigate-now');
const nextdoorNavigateCancel = document.getElementById('nextdoor-navigate-cancel');
const nextdoorNavigateClose = document.getElementById('nextdoor-navigate-close');

/** @type {((choice: 'navigate' | 'cancel') => void) | null} */
let nextdoorNavigateDialogResolve = null;

const autoBehaviorsTrialModal = document.getElementById('auto-behaviors-trial-modal');
const autoBehaviorsTrialKeep = document.getElementById('auto-behaviors-trial-keep');
const autoBehaviorsTrialDisable = document.getElementById('auto-behaviors-trial-disable');
const autoBehaviorsTrialClose = document.getElementById('auto-behaviors-trial-close');

/** @type {((choice: 'keep' | 'disable') => void) | null} */
let autoBehaviorsTrialDialogResolve = null;

const moderationQueueModal = document.getElementById('moderation-queue-modal');
const moderationQueueModalDesc = document.getElementById('moderation-queue-modal-desc');
const moderationQueueGo = document.getElementById('moderation-queue-go');
const moderationQueueStay = document.getElementById('moderation-queue-stay');
const moderationQueueClose = document.getElementById('moderation-queue-close');

/** @type {((choice: 'go' | 'stay') => void) | null} */
let moderationQueueDialogResolve = null;

const modal = document.getElementById('location-modal');
const modalError = document.getElementById('modal-error');
const modalSave = document.getElementById('modal-save');
const reportEmailModal = document.getElementById('report-email-modal');
const reportEmailInput = /** @type {HTMLInputElement} */ (document.getElementById('report-email-input'));
const reportEmailError = document.getElementById('report-email-error');
const reportEmailSave = document.getElementById('report-email-save');
const reportEmailNotNow = document.getElementById('report-email-not-now');
const reportEmailClose = document.getElementById('report-email-close');
const reportEmailModalTitle = document.getElementById('report-email-modal-title');
const reportEmailModalDesc = document.getElementById('report-email-modal-desc');
const reportEmailModalCard = reportEmailModal?.querySelector('.modal-card');
const reportEmailRemoveRow = document.getElementById('report-email-remove-row');
const reportEmailRemove = document.getElementById('report-email-remove');
const reviewDecisionModal = document.getElementById('review-decision-modal');
const reviewDecisionInput = /** @type {HTMLTextAreaElement} */ (
  document.getElementById('review-decision-input')
);
const reviewDecisionError = document.getElementById('review-decision-error');
const reviewDecisionPreflight = document.getElementById('review-decision-preflight');
const reviewDecisionCharCount = document.getElementById('review-decision-char-count');
const reviewDecisionSend = document.getElementById('review-decision-send');
const reviewDecisionCancel = document.getElementById('review-decision-cancel');
const reviewDecisionClose = document.getElementById('review-decision-close');
const reviewDecisionThumbUp = document.getElementById('review-decision-thumb-up');
const reviewDecisionThumbDown = document.getElementById('review-decision-thumb-down');
const extensionContactModal = document.getElementById('extension-contact-modal');
const extensionContactOpenBtn = document.getElementById('extension-contact-open-btn');
const extensionContactMessage = /** @type {HTMLTextAreaElement} */ (
  document.getElementById('extension-contact-message')
);
const extensionContactReply = /** @type {HTMLInputElement} */ (
  document.getElementById('extension-contact-reply')
);
const extensionContactWantReply = /** @type {HTMLInputElement | null} */ (
  document.getElementById('extension-contact-want-reply')
);
const extensionContactEmailRow = document.getElementById('extension-contact-email-row');
const extensionContactSavedEmailNote = document.getElementById('extension-contact-saved-email-note');
const extensionContactCharCount = document.getElementById('extension-contact-char-count');
const extensionContactError = document.getElementById('extension-contact-error');
const extensionContactSend = document.getElementById('extension-contact-send');
const extensionContactCancel = document.getElementById('extension-contact-cancel');
const extensionContactClose = document.getElementById('extension-contact-close');
/** While contact modal is open: user had a saved report email when opened (checkbox cannot be forced on). */
let extensionContactModalHadSavedEmail = false;

/** @type {ReturnType<typeof setTimeout> | null} */
let extensionContactReplySaveTimer = null;

function clearExtensionContactReplySaveTimer() {
  if (extensionContactReplySaveTimer != null) {
    clearTimeout(extensionContactReplySaveTimer);
    extensionContactReplySaveTimer = null;
  }
}

/**
 * Persist contact “Your email” to report email once valid (auto-save while typing).
 */
async function maybeSaveExtensionContactReplyEmail() {
  if (extensionContactModalHadSavedEmail) return;
  if (!extensionContactWantReply?.checked) return;
  if (!extensionContactReply) return;
  const raw = normalizeReportEmail(extensionContactReply.value);
  if (!raw || !isValidReportEmail(raw)) return;
  let settings = await loadSettings();
  if (normalizeReportEmail(settings.reportShareRecipientEmail || '') === raw) {
    extensionContactModalHadSavedEmail = true;
    if (reportEmailInput) reportEmailInput.value = raw;
    refreshExtensionContactSavedEmailNote(raw);
    updateExtensionContactEmailRowVisibility();
    return;
  }
  try {
    await saveSettingsPatch({
      reportShareRecipientEmail: raw,
      reportEmailPromptComplete: true,
    });
    extensionContactModalHadSavedEmail = true;
    if (reportEmailInput) reportEmailInput.value = raw;
    refreshExtensionContactSavedEmailNote(raw);
    updateExtensionContactEmailRowVisibility();
  } catch {
    // non-fatal
  }
}

function scheduleMaybeSaveExtensionContactReplyEmail() {
  if (extensionContactModalHadSavedEmail) return;
  if (!extensionContactWantReply?.checked) return;
  clearExtensionContactReplySaveTimer();
  extensionContactReplySaveTimer = setTimeout(() => {
    extensionContactReplySaveTimer = null;
    void maybeSaveExtensionContactReplyEmail();
  }, 500);
}

/**
 * @param {string} savedDisplay
 */
function refreshExtensionContactSavedEmailNote(savedDisplay) {
  if (!extensionContactSavedEmailNote) return;
  extensionContactSavedEmailNote.textContent = `We’ll use your saved report email (${savedDisplay}) when you ask for a direct reply.`;
  extensionContactSavedEmailNote.classList.remove('hidden');
}
const mainPanel = document.getElementById('main-panel');
const connectionBadge = document.getElementById('connection-badge');
const byokBadge = document.getElementById('byok-badge');
const sharedPoolQuotaLine = document.getElementById('shared-pool-quota-line');
const geminiKeyGuideLink = document.getElementById('gemini-key-guide-link');

if (geminiKeyGuideLink) {
  geminiKeyGuideLink.href = GET_GEMINI_API_KEY_GUIDE_EXTENSION_URL;
}

const extensionVersionLabel = document.getElementById('extension-version-label');
const versionLabel = formatExtensionVersionLabel();
if (extensionVersionLabel && versionLabel) {
  extensionVersionLabel.textContent = versionLabel;
  extensionVersionLabel.hidden = false;
  extensionVersionLabel.title = `Extension version ${getExtensionVersion() ?? ''}`.trim();
}
const modalLocationPicker = createStatePicker(document.getElementById('modal-location'), {
  initialValue: DEFAULT_USER_LOCATION,
  triggerId: 'modal-location-trigger',
});
const locationPicker = createStatePicker(document.getElementById('user-location'), {
  initialValue: DEFAULT_USER_LOCATION,
  triggerId: 'user-location-trigger',
});
const contentInput = /** @type {HTMLTextAreaElement} */ (document.getElementById('content'));
const DEFAULT_CONTENT_PLACEHOLDER =
  'Select text from the page, or Paste post text here…';
const pasteContentBtn = document.getElementById('paste-content-btn');
const pickContentBtn = document.getElementById('pick-content-btn');
const postContextDetails = document.getElementById('post-context-details');
const postContextInput = /** @type {HTMLTextAreaElement} */ (document.getElementById('post-context'));
/** Set true to show the “Post context (beta)” field in the side panel again. */
const SHOW_POST_CONTEXT_BETA = false;
if (postContextDetails) {
  postContextDetails.classList.toggle('hidden', !SHOW_POST_CONTEXT_BETA);
}
const analysisSelect = /** @type {HTMLSelectElement} */ (document.getElementById('analysis-type'));
const badWordsCheckbox = /** @type {HTMLInputElement} */ (document.getElementById('bad-words-enabled'));
const moderateBtn = document.getElementById('moderate-btn');
const clearContentPillBtn = document.getElementById('clear-content-pill-btn');
const moderationProgress = document.getElementById('moderation-progress');
const moderationElapsed = document.getElementById('moderation-elapsed');
const moderationLimit = document.getElementById('moderation-limit');
const abortModerateBtn = document.getElementById('abort-moderate-btn');
const statusEl = document.getElementById('status');
const moderateBlockedHint = document.getElementById('moderate-blocked-hint');
const resultsEl = document.getElementById('results');

/** @type {ReturnType<typeof setInterval> | null} */
let moderationElapsedTimer = null;
/** @type {string | null} */
let activeModerationRequestId = null;
/** After Moderate: scroll to bottom when the pointer re-enters from outside the panel. */
let pendingResultsFocusOnReenter = false;
let sidePanelPointerInside = true;

/** @type {{
 *   moderationHistoryId: string | null;
 *   moderationReportUrl: string | null;
 *   apiOrigin: string | null;
 *   provider: string | null;
 *   analysisType: string | null;
 * }} */
let lastReportContext = {
  moderationHistoryId: null,
  moderationReportUrl: null,
  apiOrigin: null,
  provider: null,
  analysisType: null,
};

/** @type {import('../lib/reportHistory.js').ReportHistoryEntry[]} */
let cachedReportHistory = [];

async function refreshCachedReportHistory() {
  cachedReportHistory = await loadReportHistory();
}

/** @type {boolean} */
let reviewDecisionSubmitBlocked = false;

/** @type {1 | -1 | null} */
let reviewDecisionRating = null;

/** Fingerprint of last successful moderation (skip duplicate API runs). */
const LAST_MODERATION_KEY_SESSION = 'lastSuccessfulModerationKey';
/** @type {string | null} */
let lastSuccessfulModerationKey = null;

/**
 * @param {string | null} key
 */
async function persistLastSuccessfulModerationKey(key) {
  lastSuccessfulModerationKey = key;
  try {
    if (key) {
      await chrome.storage.session.set({ [LAST_MODERATION_KEY_SESSION]: key });
    } else {
      await chrome.storage.session.remove(LAST_MODERATION_KEY_SESSION);
    }
  } catch {
    /* session storage unavailable */
  }
  scheduleWorkbenchPersist();
}

async function restoreLastSuccessfulModerationKeyFromSession() {
  try {
    const stored = await chrome.storage.session.get(LAST_MODERATION_KEY_SESSION);
    const key = stored[LAST_MODERATION_KEY_SESSION];
    if (typeof key === 'string' && key) {
      lastSuccessfulModerationKey = key;
    }
  } catch {
    /* ignore */
  }
}

/** Last moderation result kept for session workbench restore (not live DOM). */
/** @type {Record<string, unknown> | null} */
let lastPersistedModerationResult = null;

/** @type {{ reportEmailEnabled: boolean; reportOpenTabEnabled: boolean }} */
let lastPersistedReportFlags = { reportEmailEnabled: true, reportOpenTabEnabled: true };

const workbenchPersist = createDebouncedWorkbenchPersist(async (record) => {
  try {
    if (!workbenchRecordHasPayload(record)) return;
    await writeWorkbenchToSession(record);
  } catch {
    /* session storage unavailable */
  }
}, 150);

function collectWorkbenchState() {
  return buildWorkbenchRecord({
    content: contentInput.value,
    postContext: postContextInput.value,
    lastReportContext,
    moderationResult: lastPersistedModerationResult,
    reportFlags: lastPersistedReportFlags,
    lastSuccessfulModerationKey,
  });
}

function mirrorWorkbenchToServiceWorker(record) {
  if (!workbenchRecordHasPayload(record)) return;
  chrome.runtime.sendMessage({ type: WORKBENCH_UPDATE_MESSAGE, record }).catch(() => {});
}

function scheduleWorkbenchPersist() {
  const record = collectWorkbenchState();
  mirrorWorkbenchToServiceWorker(record);
  workbenchPersist.schedule(record);
}

async function flushWorkbenchToSession() {
  const record = collectWorkbenchState();
  try {
    if (!workbenchRecordHasPayload(record)) return;
    mirrorWorkbenchToServiceWorker(record);
    await writeWorkbenchToSession(record);
  } catch {
    /* session storage unavailable */
  }
}

async function sessionWorkbenchHasPayload() {
  try {
    const record = await readWorkbenchFromSession();
    return !!(record && workbenchRecordHasPayload(record));
  } catch {
    return false;
  }
}

function workbenchFieldsEmpty() {
  return !contentInput.value.trim() && !postContextInput.value.trim();
}

async function restoreWorkbenchFromSession() {
  try {
    const record = await readWorkbenchFromSession();
    if (!record) return;
    applyWorkbenchRecord(record);
  } catch {
    /* ignore */
  }
}

/** Rehydrate panel when Chrome tore down the document but session still has a draft. */
async function maybeRestoreWorkbenchIfFieldsEmpty() {
  if (!workbenchFieldsEmpty()) return;
  try {
    const record = await readWorkbenchFromSession();
    if (!record || !workbenchRecordHasPayload(record)) return;
    applyWorkbenchRecord(record);
  } catch {
    /* ignore */
  }
}

function scheduleWorkbenchRestoreRetries() {
  for (const ms of [150, 400, 1000]) {
    setTimeout(() => {
      void maybeRestoreWorkbenchIfFieldsEmpty();
    }, ms);
  }
}

/**
 * @param {import('../lib/sidePanelWorkbench.js').SidePanelWorkbenchRecord} record
 */
function applyWorkbenchRecord(record) {
  contentInput.value = record.content;
  postContextInput.value = record.postContext;
  lastReportContext = { ...record.lastReportContext };
  void persistLastSuccessfulModerationKey(record.lastSuccessfulModerationKey);
  lastPersistedReportFlags = { ...record.reportFlags };
  if (record.moderationResult) {
    lastPersistedModerationResult = record.moderationResult;
    renderResults(
      record.moderationResult,
      record.lastReportContext.apiOrigin,
      record.reportFlags,
    );
  } else {
    lastPersistedModerationResult = null;
    resultsEl.classList.add('hidden');
  }
  updateModerateBtnPrompt();
  syncPickContentButton();
}

/**
 * @param {unknown} rawRecord
 */
function applyWorkbenchFromPush(rawRecord) {
  const record = parseWorkbenchRecord(rawRecord);
  if (!record || !workbenchRecordHasPayload(record)) return;
  const lostContent = record.content.trim() && !contentInput.value.trim();
  if (workbenchFieldsEmpty() || lostContent) {
    applyWorkbenchRecord(record);
  }
}

/**
 * @param {string} content
 * @param {string} postContext
 * @param {string} analysisType
 * @param {boolean} badWordsEnabled
 * @param {string} userLocation
 * @param {string} [ragProvider]
 */
function moderationRequestKey(
  content,
  postContext,
  analysisType,
  badWordsEnabled,
  userLocation,
  ragProvider = '',
) {
  return JSON.stringify({
    c: content,
    p: postContext.trim(),
    a: analysisType,
    b: badWordsEnabled,
    l: (userLocation || '').trim(),
    r: (ragProvider || '').trim(),
  });
}

function currentFeedLocationForRequestKey() {
  return resolveStoredUserLocation(locationPicker.getValue());
}

/** @type {'onboarding' | 'sendReport' | 'sendReportHistory'} */
let reportEmailModalMode = 'onboarding';
/** @type {HTMLButtonElement | null} */
let pendingEmailReportButton = null;

function setPickerValues(value) {
  const resolved = resolveStoredUserLocation(value);
  modalLocationPicker.setValue(resolved);
  locationPicker.setValue(resolved);
}

function statePickerBusy() {
  return modalLocationPicker.isListOpen() || locationPicker.isListOpen();
}

function syncMainPanelBlocked() {
  const locationOpen = modal && !modal.classList.contains('hidden');
  const emailOpen = reportEmailModal && !reportEmailModal.classList.contains('hidden');
  const reviewOpen = reviewDecisionModal && !reviewDecisionModal.classList.contains('hidden');
  const contactOpen = extensionContactModal && !extensionContactModal.classList.contains('hidden');
  const nextdoorNavOpen =
    nextdoorNavigateModal && !nextdoorNavigateModal.classList.contains('hidden');
  const moderationQueueOpen =
    moderationQueueModal && !moderationQueueModal.classList.contains('hidden');
  const autoBehaviorsTrialOpen =
    autoBehaviorsTrialModal && !autoBehaviorsTrialModal.classList.contains('hidden');
  const trialHistoryOpen =
    trialEndedHistoryModal && !trialEndedHistoryModal.classList.contains('hidden');
  const confirmHistoryEmailOpen =
    confirmHistoryEmailModal && !confirmHistoryEmailModal.classList.contains('hidden');
  const blocked =
    locationOpen ||
    emailOpen ||
    reviewOpen ||
    contactOpen ||
    nextdoorNavOpen ||
    moderationQueueOpen ||
    autoBehaviorsTrialOpen ||
    trialHistoryOpen ||
    confirmHistoryEmailOpen;
  mainPanel.classList.toggle('blocked', blocked);
  mainPanel.setAttribute('aria-hidden', blocked ? 'true' : 'false');
}

function showLocationModal(show) {
  modal.classList.toggle('hidden', !show);
  syncMainPanelBlocked();
  if (show) {
    abortPickMode();
    modalLocationPicker.focus();
  }
}

function setReportEmailModalError(msg) {
  if (!reportEmailError) return;
  if (!msg) {
    reportEmailError.classList.add('hidden');
    reportEmailError.textContent = '';
    return;
  }
  reportEmailError.textContent = msg;
  reportEmailError.classList.remove('hidden');
}

function setReportEmailRemoveVisible(show) {
  if (!reportEmailRemoveRow) return;
  reportEmailRemoveRow.classList.toggle('hidden', !show);
  reportEmailRemoveRow.hidden = !show;
}

function applyReportEmailModalMode(mode, { hasSavedEmail = false } = {}) {
  reportEmailModalMode = mode;
  reportEmailModalCard?.classList.toggle(
    'email-send-mode',
    mode === 'sendReport' || mode === 'sendReportHistory',
  );
  if (mode === 'sendReportHistory') {
    if (reportEmailModalTitle) reportEmailModalTitle.textContent = 'Email your trial reports';
    if (reportEmailModalDesc) {
      reportEmailModalDesc.textContent =
        'Enter your email address. We will send a thank-you message with links to your saved trial reports (up to five).';
    }
    if (reportEmailSave) {
      reportEmailSave.textContent = 'Send it';
      reportEmailSave.classList.add('primary');
    }
    if (reportEmailNotNow) reportEmailNotNow.textContent = 'Cancel';
    setReportEmailRemoveVisible(hasSavedEmail);
    return;
  }
  if (mode === 'sendReport') {
    if (reportEmailModalTitle) reportEmailModalTitle.textContent = 'Email report';
    if (reportEmailModalDesc) {
      reportEmailModalDesc.textContent =
        'Edit the address, clear the field to type a new one, or remove the saved email below. Send saves the address and emails this report.';
    }
    if (reportEmailSave) {
      reportEmailSave.textContent = 'Send it';
      reportEmailSave.classList.add('primary');
    }
    if (reportEmailNotNow) reportEmailNotNow.textContent = 'Cancel';
    setReportEmailRemoveVisible(hasSavedEmail);
  } else {
    if (reportEmailModalTitle) reportEmailModalTitle.textContent = 'Report email (optional)';
    if (reportEmailModalDesc) {
      reportEmailModalDesc.textContent =
        'Used when you click Email report on a saved moderation result. You can add or change this later in Options.';
    }
    if (reportEmailSave) {
      reportEmailSave.textContent = 'Save';
      reportEmailSave.classList.add('primary');
    }
    if (reportEmailNotNow) reportEmailNotNow.textContent = 'Not now';
    setReportEmailRemoveVisible(false);
  }
}

function closeReportEmailModal() {
  pendingEmailReportButton = null;
  applyReportEmailModalMode('onboarding');
  showReportEmailModal(false);
}

function showReportEmailModal(show) {
  if (!reportEmailModal) return;
  reportEmailModal.classList.toggle('hidden', !show);
  syncMainPanelBlocked();
  if (show) {
    setReportEmailModalError('');
    reportEmailInput.focus();
  }
}

async function maybeShowReportEmailModal() {
  const settings = await loadSettings();
  if (!shouldShowReportEmailPrompt(settings)) {
    closeReportEmailModal();
    syncMainPanelBlocked();
    return;
  }
  applyReportEmailModalMode('onboarding');
  reportEmailInput.value = settings.reportShareRecipientEmail || '';
  showReportEmailModal(true);
}

async function dismissReportEmailPrompt() {
  await saveSettingsPatch({ reportEmailPromptComplete: true });
  closeReportEmailModal();
}

async function dismissReportEmailModal() {
  if (reportEmailModalMode === 'sendReport' || reportEmailModalMode === 'sendReportHistory') {
    closeReportEmailModal();
    return;
  }
  await dismissReportEmailPrompt();
}

async function removeSavedReportEmailFromModal() {
  setReportEmailModalError('');
  await saveSettingsPatch({ reportShareRecipientEmail: '' });
  reportEmailInput.value = '';
  setReportEmailRemoveVisible(false);
  setStatus('Saved report email removed.');
  closeReportEmailModal();
}

async function saveReportEmailFromModal() {
  setReportEmailModalError('');
  const raw = normalizeReportEmail(reportEmailInput.value);
  if (reportEmailModalMode === 'sendReportHistory') {
    if (!raw || !isValidReportEmail(raw)) {
      setReportEmailModalError('Enter a valid email address.');
      return;
    }
    await saveSettingsPatch({
      reportShareRecipientEmail: raw,
      reportEmailPromptComplete: true,
    });
    closeReportEmailModal();
    await sendReportHistoryEmailFlow(raw);
    return;
  }
  if (reportEmailModalMode === 'sendReport') {
    if (!raw || !isValidReportEmail(raw)) {
      setReportEmailModalError('Enter a valid email address.');
      return;
    }
    await saveSettingsPatch({
      reportShareRecipientEmail: raw,
      reportEmailPromptComplete: true,
    });
    const button = pendingEmailReportButton;
    closeReportEmailModal();
    await sendEmailReportFlow(button, raw);
    return;
  }
  if (raw && !isValidReportEmail(raw)) {
    setReportEmailModalError('Enter a valid email address or leave blank.');
    return;
  }
  await saveSettingsPatch({
    reportShareRecipientEmail: raw,
    reportEmailPromptComplete: true,
  });
  closeReportEmailModal();
}

function setExtensionContactError(msg) {
  if (!extensionContactError) return;
  if (!msg) {
    extensionContactError.classList.add('hidden');
    extensionContactError.textContent = '';
    return;
  }
  extensionContactError.textContent = msg;
  extensionContactError.classList.remove('hidden');
}

function updateExtensionContactCharCount() {
  if (!extensionContactCharCount || !extensionContactMessage) return;
  const n = extensionContactMessage.value.length;
  extensionContactCharCount.textContent = `${n} / 8000`;
}

/**
 * @param {import('../lib/userSettings.js').SettingsSnapshot} settings
 */
function applyExtensionContactModalOpenState(settings) {
  const saved = normalizeReportEmail(settings.reportShareRecipientEmail || '');
  extensionContactModalHadSavedEmail = Boolean(saved && isValidReportEmail(saved));

  if (extensionContactSavedEmailNote) {
    if (extensionContactModalHadSavedEmail) {
      refreshExtensionContactSavedEmailNote(saved);
    } else {
      extensionContactSavedEmailNote.textContent = '';
      extensionContactSavedEmailNote.classList.add('hidden');
    }
  }

  if (extensionContactWantReply) {
    extensionContactWantReply.checked = extensionContactModalHadSavedEmail;
  }

  updateExtensionContactEmailRowVisibility();
}

function updateExtensionContactEmailRowVisibility() {
  const showEmailField =
    !extensionContactModalHadSavedEmail && Boolean(extensionContactWantReply?.checked);
  if (extensionContactEmailRow) {
    extensionContactEmailRow.classList.toggle('hidden', !showEmailField);
  }
  if (extensionContactReply && !showEmailField) {
    extensionContactReply.value = '';
  }
}

async function showExtensionContactModal() {
  if (!extensionContactModal) return;
  setExtensionContactError('');
  let s;
  try {
    s = await loadSettings();
  } catch (err) {
    setExtensionContactError(err instanceof Error ? err.message : String(err));
    return;
  }
  applyExtensionContactModalOpenState(s);
  if (extensionContactMessage) extensionContactMessage.value = '';
  updateExtensionContactCharCount();
  extensionContactModal.classList.remove('hidden');
  syncMainPanelBlocked();
  extensionContactMessage?.focus();
}

function hideExtensionContactModal() {
  if (!extensionContactModal) return;
  clearExtensionContactReplySaveTimer();
  extensionContactModal.classList.add('hidden');
  setExtensionContactError('');
  syncMainPanelBlocked();
}

async function sendExtensionContactFromModal() {
  if (!extensionContactSend || !extensionContactMessage) return;
  setExtensionContactError('');
  const message = extensionContactMessage.value.trim();
  if (!message) {
    setExtensionContactError('Enter a message.');
    return;
  }
  let settings;
  try {
    settings = await loadSettings();
  } catch (err) {
    setExtensionContactError(err instanceof Error ? err.message : String(err));
    return;
  }
  const wantReply = Boolean(extensionContactWantReply?.checked);
  if (wantReply && !extensionContactModalHadSavedEmail) {
    await maybeSaveExtensionContactReplyEmail();
    try {
      settings = await loadSettings();
    } catch (err) {
      setExtensionContactError(err instanceof Error ? err.message : String(err));
      return;
    }
  }
  const saved = normalizeReportEmail(settings.reportShareRecipientEmail || '');
  const hasSaved = Boolean(saved && isValidReportEmail(saved));

  /** @type {string | undefined} */
  let replyEmail;
  if (wantReply && hasSaved && extensionContactModalHadSavedEmail) {
    replyEmail = saved;
  } else if (wantReply && !hasSaved) {
    const raw = extensionContactReply?.value.trim() || '';
    if (!raw) {
      setExtensionContactError('Enter your email for a direct reply, or turn off “I want a direct reply”.');
      return;
    }
    if (!isValidReportEmail(raw)) {
      setExtensionContactError('Enter a valid email address.');
      return;
    }
    replyEmail = raw;
  } else {
    replyEmail = undefined;
  }

  const api = resolveApiConfig(settings.envProfileId, settings.customApiOrigin);
  if (!api.apiOrigin) {
    setExtensionContactError('Invalid API origin. Set Options → environment profile.');
    return;
  }
  const permitted = await ensureHostPermission(api.apiOrigin);
  if (!permitted) {
    setExtensionContactError(
      `Host permission denied for ${formatApiProfileUiLabel(api)}. Allow access in the prompt or Options.`,
    );
    return;
  }
  extensionContactSend.disabled = true;
  try {
    const lastCtx = await loadLastModerationContactContext();
    const optionsSnapshot = buildExtensionContactOptionsSnapshot(settings, {
      analysisType: analysisSelect?.value || undefined,
      badWordsEnabled: badWordsCheckbox?.checked,
    });
    await postExtensionContact(api.apiOrigin, {
      message,
      replyEmail,
      wantsDirectReply: Boolean(replyEmail),
      lastModerationReport: serializeLastModerationReportForContact(lastCtx),
      optionsSnapshot,
    });
    hideExtensionContactModal();
    setStatus(
      wantReply && replyEmail
        ? 'Message sent. We may reply at your email.'
        : 'Message sent.',
    );
  } catch (err) {
    setExtensionContactError(err instanceof Error ? err.message : String(err));
  } finally {
    extensionContactSend.disabled = false;
  }
}

function setModalError(msg) {
  if (!msg) {
    modalError.classList.add('hidden');
    modalError.textContent = '';
    return;
  }
  modalError.textContent = msg;
  modalError.classList.remove('hidden');
}

async function refreshConnectionBadge() {
  const settings = await loadSettings();
  const api = resolveSettingsApiConfig(settings, isStoreBuild());
  connectionBadge.textContent = formatApiProfileUiLabel(api);
  await refreshByokBadge(settings);
}

/**
 * @param {import('../lib/userSettings.js').ExtensionSettings} settings
 * @returns {Promise<number | null>}
 */
async function sharedPoolRemainingForUi(settings) {
  if (hasSavedGeminiKey(settings)) return null;
  const used = await getSharedPoolModerationsUsed();
  return getSharedPoolRemaining(used);
}

function clearSharedPoolInfoStatus() {
  if (!statusEl) return;
  const msg = statusEl.textContent || '';
  if (
    !statusEl.classList.contains('status-info') ||
    !/shared pool|shared moderations|limit reached|free shared trial|Save your own Gemini/i.test(msg)
  ) {
    return;
  }
  statusEl.textContent = '';
  statusEl.classList.remove('status-info');
}

/**
 * @param {import('../lib/userSettings.js').ExtensionSettings} [settingsIn]
 */
function applyContentPlaceholderForSharedPool(remaining, hasKey) {
  if (!contentInput) return;
  if (hasKey || remaining > 0) {
    contentInput.placeholder = DEFAULT_CONTENT_PLACEHOLDER;
    return;
  }
  contentInput.placeholder = formatSharedPoolRemainingLabel(0);
}

async function refreshSharedPoolQuotaLine(settingsIn) {
  const settings = settingsIn || (await loadSettings());
  const hasKey = hasSavedGeminiKey(settings);
  const remaining = hasKey ? 1 : (await sharedPoolRemainingForUi(settings)) ?? 0;
  applyContentPlaceholderForSharedPool(remaining, hasKey);

  if (!sharedPoolQuotaLine) return;
  if (hasKey) {
    sharedPoolQuotaLine.textContent = '';
    sharedPoolQuotaLine.hidden = true;
    sharedPoolQuotaLine.classList.add('hidden');
    sharedPoolQuotaLine.classList.remove('shared-pool-quota-line--exhausted');
    return;
  }
  sharedPoolQuotaLine.textContent = formatSharedPoolRemainingLabel(remaining);
  sharedPoolQuotaLine.hidden = false;
  sharedPoolQuotaLine.classList.remove('hidden');
  sharedPoolQuotaLine.classList.toggle('shared-pool-quota-line--exhausted', remaining === 0);
}

async function refreshModerateToolbarButton(settingsIn) {
  if (!(moderateBtn instanceof HTMLButtonElement)) return;
  if (activeModerationRequestId != null) return;

  if (pickModeInProgress) {
    moderateBtn.disabled = true;
    moderateBtn.classList.add('moderate-toolbar-muted');
    moderateBtn.classList.remove('moderate-toolbar-ready');
    moderateBtn.title = 'Finish or cancel text selection on the page first.';
    return;
  }

  const onNextdoor = await isFocusedTabNextdoorInPanelWindow();
  if (!onNextdoor) {
    moderateBtn.disabled = false;
    moderateBtn.classList.add('moderate-toolbar-muted');
    moderateBtn.classList.remove('moderate-toolbar-ready');
    moderateBtn.title = 'Open your Nextdoor tab to moderate.';
    return;
  }

  const hasContent = Boolean(contentInput.value.trim());
  const settings = settingsIn || (await loadSettings());
  let poolBlocked = false;
  if (!hasSavedGeminiKey(settings)) {
    poolBlocked = !(await canUseSharedPoolForModeration(settings));
  }

  if (!hasContent) {
    moderateBtn.disabled = poolBlocked ? false : true;
    moderateBtn.classList.add('moderate-toolbar-muted');
    moderateBtn.classList.remove('moderate-toolbar-ready');
    if (poolBlocked) {
      moderateBtn.title =
        'Free shared trial over — click for how to add your Gemini key in Options.';
    } else {
      moderateBtn.removeAttribute('title');
    }
    return;
  }

  const loc = resolveStoredUserLocation(settings.userLocation);
  const alreadyModerated =
    moderationRequestKey(
      contentInput.value.trim(),
      postContextInput.value.trim(),
      analysisSelect.value,
      badWordsCheckbox.checked,
      loc,
      settings.ragProvider,
    ) === lastSuccessfulModerationKey;
  const ready = !poolBlocked && !alreadyModerated;

  moderateBtn.disabled = pickModeInProgress || !hasContent;
  moderateBtn.classList.toggle('moderate-toolbar-muted', !ready);
  moderateBtn.classList.toggle('moderate-toolbar-ready', ready);
  if (poolBlocked) {
    moderateBtn.title =
      'Free shared trial over — click for how to add your Gemini key in Options.';
  } else if (alreadyModerated) {
    moderateBtn.title =
      'Already moderated this text with these settings. Edit content, change analysis, provider, or feed location, or Clear content to run again.';
  } else {
    moderateBtn.removeAttribute('title');
    hideModerateBlockedHint();
  }
}

function delayMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * @returns {Promise<number | null>}
 */
async function resolveNewsFeedTabIdForAutoModerate() {
  /** @type {number[]} */
  const candidateIds = [];

  const stored = await chrome.storage.session.get(AUTO_NAV_WATCH_TAB_SESSION_KEY);
  const storedId = stored[AUTO_NAV_WATCH_TAB_SESSION_KEY];
  if (typeof storedId === 'number') candidateIds.push(storedId);

  for (const query of [
    { active: true, lastFocusedWindow: true },
    { active: true, currentWindow: true },
  ]) {
    const [active] = await chrome.tabs.query(query);
    if (active?.id != null && !candidateIds.includes(active.id)) candidateIds.push(active.id);
  }

  for (const id of candidateIds) {
    const tab = await chrome.tabs.get(id).catch(() => null);
    if (tab?.id != null && isNextdoorNewsFeedUrl(tab.url)) return tab.id;
  }
  return null;
}

/**
 * @param {number | undefined} tabId
 * @param {string | undefined} tabUrl
 * @returns {Promise<number | null>}
 */
async function resolveModerationQueueCount(tabId, tabUrl) {
  const session = await chrome.storage.session.get([
    PENDING_AUTO_MODERATE_COUNT_SESSION_KEY,
    MODERATION_QUEUE_COUNT_SESSION_KEY,
    MODERATION_QUEUE_PATH_SESSION_KEY,
    MODERATION_QUEUE_UPDATED_SESSION_KEY,
  ]);

  const pending = session[PENDING_AUTO_MODERATE_COUNT_SESSION_KEY];
  if (typeof pending === 'number' && pending > 0) return pending;

  if (tabUrl) {
    const fromObserver = moderationQueueCountFromSession(tabUrl, session);
    if (fromObserver != null) return fromObserver;
  }

  if (tabId != null) return peekNextdoorModerationQueueCount(tabId);
  return null;
}

function hideAutoBehaviorsTrialDialog() {
  autoBehaviorsTrialModal?.classList.add('hidden');
  syncMainPanelBlocked();
}

function finishAutoBehaviorsTrialDialog(/** @type {'keep' | 'disable'} */ choice) {
  hideAutoBehaviorsTrialDialog();
  const resolve = autoBehaviorsTrialDialogResolve;
  autoBehaviorsTrialDialogResolve = null;
  resolve?.(choice);
}

/** @returns {Promise<'keep' | 'disable'>} */
function promptAutoBehaviorsTrialDialog() {
  if (!autoBehaviorsTrialModal) return Promise.resolve('keep');
  autoBehaviorsTrialModal.classList.remove('hidden');
  syncMainPanelBlocked();
  autoBehaviorsTrialKeep?.focus();
  return new Promise((resolve) => {
    autoBehaviorsTrialDialogResolve = resolve;
  });
}

autoBehaviorsTrialKeep?.addEventListener('click', () => finishAutoBehaviorsTrialDialog('keep'));
autoBehaviorsTrialDisable?.addEventListener('click', () => finishAutoBehaviorsTrialDialog('disable'));
autoBehaviorsTrialClose?.addEventListener('click', () => finishAutoBehaviorsTrialDialog('keep'));

/**
 * Once per install on shared pool (no saved key): offer to disable Auto Nav and Auto Moderate.
 * @param {Awaited<ReturnType<typeof loadSettings>>} settings
 * @returns {Promise<Awaited<ReturnType<typeof loadSettings>>>}
 */
async function maybeAutoBehaviorsTrialOffer(settings) {
  const seen = await getAutoBehaviorsTrialOfferSeen();
  if (!shouldShowAutoBehaviorsTrialOffer(settings, seen)) return settings;

  const choice = await promptAutoBehaviorsTrialDialog();
  await markAutoBehaviorsTrialOfferSeen();

  if (choice === 'disable') {
    await saveSettingsPatch({ autoNavEnabled: false, autoModerateEnabled: false });
    return { ...settings, autoNavEnabled: false, autoModerateEnabled: false };
  }
  return settings;
}

let autoModerateOfferInFlight = false;

async function runAutoModerateOfferCheck() {
  if (autoModerateOfferInFlight) return;
  if (moderationQueueModal && !moderationQueueModal.classList.contains('hidden')) return;
  autoModerateOfferInFlight = true;
  try {
    const settings = await loadSettings();
    const tabId = await resolveNewsFeedTabIdForAutoModerate();
    const tab = tabId != null ? await chrome.tabs.get(tabId).catch(() => null) : null;
    await maybeOfferModerationQueuePrompt(settings, tabId ?? undefined, tab?.url);
  } finally {
    autoModerateOfferInFlight = false;
  }
}

/**
 * @param {number} count
 * @returns {string}
 */
function moderationQueuePromptMessage(count) {
  const noun = count === 1 ? 'post' : 'posts';
  return `Nextdoor shows ${count} reported ${noun} waiting for your review and vote. Open the moderation feed to work through the queue, or stay on the news feed.`;
}

/** @returns {Promise<'go' | 'stay'>} */
function promptModerationQueueDialog(count) {
  if (!moderationQueueModal) return Promise.resolve('stay');
  if (moderationQueueModalDesc) {
    moderationQueueModalDesc.textContent = moderationQueuePromptMessage(count);
  }
  moderationQueueModal.classList.remove('hidden');
  syncMainPanelBlocked();
  moderationQueueGo?.focus();
  return new Promise((resolve) => {
    moderationQueueDialogResolve = resolve;
  });
}

function hideModerationQueueDialog() {
  moderationQueueModal?.classList.add('hidden');
  syncMainPanelBlocked();
}

function finishModerationQueueDialog(/** @type {'go' | 'stay'} */ choice) {
  hideModerationQueueDialog();
  const resolve = moderationQueueDialogResolve;
  moderationQueueDialogResolve = null;
  resolve?.(choice);
}

moderationQueueGo?.addEventListener('click', () => finishModerationQueueDialog('go'));
moderationQueueStay?.addEventListener('click', () => finishModerationQueueDialog('stay'));
moderationQueueClose?.addEventListener('click', () => finishModerationQueueDialog('stay'));

/**
 * @param {Awaited<ReturnType<typeof loadSettings>>} settings
 * @param {number} [tabIdHint]
 * @param {string} [tabUrlHint]
 */
async function maybeOfferModerationQueuePrompt(settings, tabIdHint, tabUrlHint) {
  if (!settings.autoModerateEnabled) return;
  if (pickModeInProgress) return;
  if (moderationQueueModal && !moderationQueueModal.classList.contains('hidden')) return;
  const draft = await peekPendingModerationDraft();
  if (draft) return;
  const dismissed = await chrome.storage.session.get(AUTO_MODERATE_DISMISSED_SESSION_KEY);
  if (dismissed[AUTO_MODERATE_DISMISSED_SESSION_KEY]) return;

  const tabId = tabIdHint ?? (await resolveNewsFeedTabIdForAutoModerate());
  let tabUrl = tabUrlHint;
  if (!tabUrl && tabId != null) {
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    tabUrl = tab?.url;
  }

  let count = await resolveModerationQueueCount(tabId ?? undefined, tabUrl);
  if (count == null) {
    await delayMs(600);
    count = await resolveModerationQueueCount(tabId ?? undefined, tabUrl);
  }
  if (count == null) return;

  const choice = await promptModerationQueueDialog(count);
  await chrome.storage.session.remove([PENDING_AUTO_MODERATE_COUNT_SESSION_KEY]);
  if (choice === 'go') {
    const targetTabId = tabId ?? (await resolveNewsFeedTabIdForAutoModerate());
    if (targetTabId != null) {
      await navigateWatchTabToModerationFeed(targetTabId);
      await syncFocusedTabModerationPolicy();
    }
  } else {
    await chrome.storage.session.set({ [AUTO_MODERATE_DISMISSED_SESSION_KEY]: true });
  }
}

async function navigateToNextdoorFeedOnPanelOpen() {
  if (pickModeInProgress) return;
  const draft = await peekPendingModerationDraft();
  if (draft) return;
  let settings = await loadSettings();
  settings = await maybeAutoBehaviorsTrialOffer(settings);
  let tabId;
  try {
    const openResult = await openNextdoorNewsFeedForModeration({ enabled: settings.autoNavEnabled });
    tabId = openResult.tabId ?? (await resolveNewsFeedTabIdForAutoModerate()) ?? undefined;
  } catch {
    tabId = (await resolveNewsFeedTabIdForAutoModerate()) ?? undefined;
  }
  await runAutoModerateOfferCheck();
}

async function refreshSharedPoolStatusHint() {
  if (!statusEl) return;
  if (activeModerationRequestId != null) return;
  const settings = await loadSettings();
  if (hasSavedGeminiKey(settings)) {
    clearSharedPoolInfoStatus();
    return;
  }
  const remaining = await sharedPoolRemainingForUi(settings);
  if (remaining === 0) {
    if (statusEl) {
      statusEl.classList.remove('error');
      statusEl.classList.add('status-info');
      fillSharedPoolTrialEndedContent(statusEl);
    }
    await syncPasteContentButton(settings);
    return;
  }
  setInfoStatus(sharedPoolActiveStatusMessage(remaining));
  await syncPasteContentButton(settings);
}

async function refreshByokBadge(settingsIn) {
  if (!byokBadge) return;
  const settings = settingsIn || (await loadSettings());
  const hasKey = hasSavedGeminiKey(settings);

  byokBadge.classList.remove('hidden', 'byok-badge--on', 'byok-badge--off', 'byok-badge--no-key');
  byokBadge.hidden = false;

  if (hasKey) {
    byokBadge.classList.add('byok-badge--on');
    byokBadge.textContent = 'Your key · On';
    byokBadge.title =
      'Your saved key is used for every moderation — click for Options (Remove key to use the shared pool)';
    byokBadge.setAttribute('aria-pressed', 'true');
  } else {
    byokBadge.classList.add('byok-badge--off', 'byok-badge--no-key');
    byokBadge.textContent = sharedPoolByokOffBadgeLabel();
    byokBadge.title = sharedPoolByokOffBadgeTitle();
    byokBadge.setAttribute('aria-pressed', 'false');
  }
  await refreshModerateToolbarButton(settings);
  await refreshSharedPoolQuotaLine(settings);
  const recaptchaNotice = document.getElementById('recaptcha-notice');
  if (recaptchaNotice instanceof HTMLElement) {
    recaptchaNotice.hidden = isByokConfigured(settings);
  }
}

async function handleByokBadgeClick() {
  const settings = await loadSettings();
  const hasKey = hasSavedGeminiKey(settings);

  try {
    if (!hasKey) {
      if (shouldClearByokWithoutKey(settings)) {
        await saveSettingsPatch({ geminiByokEnabled: false });
      }
      const remaining = await sharedPoolRemainingForUi(settings);
      if (remaining === 0) {
        statusEl.classList.remove('error');
        statusEl.classList.add('status-info');
        fillSharedPoolTrialEndedContent(statusEl);
      } else {
        setInfoStatus(sharedPoolActiveStatusMessage(remaining));
      }
      await refreshByokBadge(await loadSettings());
    } else {
      setInfoStatus(
        'Your saved key is always used for moderations. Remove key in Options to use the shared pool again.',
      );
    }
    await openOptionsPage({ focusGeminiKey: !hasKey });
  } catch (err) {
    setStatus(err instanceof Error ? err.message : String(err), true);
  }
}

/** Pull latest settings into header badges, location picker, etc. */
async function syncSidePanelFromStorage() {
  const settings = await loadSettings();
  if (shouldClearByokWithoutKey(settings)) {
    await saveSettingsPatch({ geminiByokEnabled: false });
  } else if (hasSavedGeminiKey(settings) && !settings.geminiByokEnabled) {
    await saveSettingsPatch({ geminiByokEnabled: true });
  }
  await refreshConnectionBadge();
  await refreshSharedPoolStatusHint();
  const refreshed = await loadSettings();
  if (!statePickerBusy() && hasValidUserLocation(refreshed.userLocation)) {
    setPickerValues(refreshed.userLocation);
  }
  syncPickContentButton();
  await refreshModerateToolbarButton(refreshed);
  await syncPasteContentButton(refreshed);
}

async function maybeMigrateStoredLocation(settings) {
  const raw = settings.userLocation;
  if (!raw) return;
  const canonical = canonicalUsState(raw);
  if (canonical && canonical !== raw) {
    await saveUserLocation(canonical, { onboarding: settings.locationOnboardingComplete });
  }
}

async function initLocationUi() {
  const settings = await loadSettings();
  await maybeMigrateStoredLocation(settings);
  const refreshed = await loadSettings();

  if (!isFeedLocationConfirmed(refreshed)) {
    setPickerValues(refreshed.userLocation);
    showLocationModal(true);
    showReportEmailModal(false);
    return;
  }

  setPickerValues(refreshed.userLocation);
  showLocationModal(false);
  await maybeShowReportEmailModal();
  await maybeShowTrialEndedHistoryOnPanelOpen();
}

modalSave.addEventListener('click', async () => {
  setModalError('');
  modalLocationPicker.closeList();
  const selected = modalLocationPicker.getValue();
  try {
    await saveUserLocation(selected, { onboarding: true });
    locationPicker.setValue(selected);
    showLocationModal(false);
    await maybeShowReportEmailModal();
    await maybeShowTrialEndedHistoryOnPanelOpen();
  } catch (err) {
    setModalError(err instanceof Error ? err.message : String(err));
  }
});

reportEmailSave?.addEventListener('click', () => {
  saveReportEmailFromModal().catch((err) => {
    setReportEmailModalError(err instanceof Error ? err.message : String(err));
  });
});

reportEmailNotNow?.addEventListener('click', () => {
  dismissReportEmailModal().catch((err) => {
    setReportEmailModalError(err instanceof Error ? err.message : String(err));
  });
});

reportEmailClose?.addEventListener('click', () => {
  dismissReportEmailModal().catch((err) => {
    setReportEmailModalError(err instanceof Error ? err.message : String(err));
  });
});

reportEmailRemove?.addEventListener('click', () => {
  removeSavedReportEmailFromModal().catch((err) => {
    setReportEmailModalError(err instanceof Error ? err.message : String(err));
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (trialEndedHistoryModal && !trialEndedHistoryModal.classList.contains('hidden')) {
    e.preventDefault();
    closeTrialEndedHistoryModal();
    return;
  }
  if (confirmHistoryEmailModal && !confirmHistoryEmailModal.classList.contains('hidden')) {
    e.preventDefault();
    finishConfirmHistoryEmailDialog('cancel');
    return;
  }
  if (extensionContactModal && !extensionContactModal.classList.contains('hidden')) {
    e.preventDefault();
    hideExtensionContactModal();
    return;
  }
  if (reviewDecisionModal && !reviewDecisionModal.classList.contains('hidden')) {
    e.preventDefault();
    closeReviewDecisionModal();
    return;
  }
  if (reportEmailModal && !reportEmailModal.classList.contains('hidden')) {
    e.preventDefault();
    dismissReportEmailModal().catch(() => {});
  }
});

reviewDecisionCancel?.addEventListener('click', () => closeReviewDecisionModal());
reviewDecisionClose?.addEventListener('click', () => closeReviewDecisionModal());
reviewDecisionSend?.addEventListener('click', () => {
  sendReviewDecisionFromModal().catch((err) => {
    setReviewDecisionError(err instanceof Error ? err.message : String(err));
  });
});
reviewDecisionInput?.addEventListener('input', () => updateReviewDecisionCharCount());
reviewDecisionThumbUp?.addEventListener('click', () => {
  setReviewDecisionRating(reviewDecisionRating === 1 ? null : 1);
});
reviewDecisionThumbDown?.addEventListener('click', () => {
  setReviewDecisionRating(reviewDecisionRating === -1 ? null : -1);
});

extensionContactOpenBtn?.addEventListener('click', () => {
  showExtensionContactModal().catch((err) => {
    setExtensionContactError(err instanceof Error ? err.message : String(err));
  });
});
extensionContactSend?.addEventListener('click', () => {
  sendExtensionContactFromModal().catch((err) => {
    setExtensionContactError(err instanceof Error ? err.message : String(err));
  });
});
extensionContactCancel?.addEventListener('click', () => hideExtensionContactModal());
extensionContactClose?.addEventListener('click', () => hideExtensionContactModal());
extensionContactMessage?.addEventListener('input', () => updateExtensionContactCharCount());
extensionContactWantReply?.addEventListener('change', () => {
  if (!extensionContactWantReply?.checked) {
    clearExtensionContactReplySaveTimer();
  }
  updateExtensionContactEmailRowVisibility();
  if (extensionContactWantReply?.checked) {
    scheduleMaybeSaveExtensionContactReplyEmail();
  }
});
extensionContactReply?.addEventListener('input', () => {
  scheduleMaybeSaveExtensionContactReplyEmail();
});
extensionContactReply?.addEventListener('blur', () => {
  clearExtensionContactReplySaveTimer();
  void maybeSaveExtensionContactReplyEmail();
});

locationPicker.onChange(async (selected) => {
  const settings = await loadSettings();
  if (settings.userLocation === selected) return;
  try {
    await saveUserLocation(selected, { onboarding: settings.locationOnboardingComplete });
    updateModerateBtnPrompt();
  } catch {
    locationPicker.setValue(settings.userLocation || DEFAULT_USER_LOCATION);
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[REPORT_HISTORY_STORAGE_KEY]) {
    cachedReportHistory = parseReportHistoryList(changes[REPORT_HISTORY_STORAGE_KEY].newValue);
    void syncPasteContentButton();
    if (
      lastPersistedModerationResult &&
      lastPersistedReportFlags &&
      !resultsEl.classList.contains('hidden') &&
      hasSavedReportForActions(lastPersistedModerationResult)
    ) {
      renderResults(
        lastPersistedModerationResult,
        lastReportContext.apiOrigin,
        lastPersistedReportFlags,
      );
    }
  }
  if (changes.userLocation && !statePickerBusy()) {
    const next = changes.userLocation.newValue;
    if (hasValidUserLocation(next)) setPickerValues(next);
    updateModerateBtnPrompt();
  }
  if (
    changes.envProfileId ||
    changes.customApiOrigin ||
    changes[STORAGE_KEYS.geminiApiKey] ||
    changes[STORAGE_KEYS.geminiByokEnabled] ||
    changes[STORAGE_KEYS.ragProvider] ||
    changes[SHARED_POOL_STORAGE_KEY]
  ) {
    syncSidePanelFromStorage()
      .then(() => maybeShowTrialEndedHistoryOnPanelOpen())
      .catch(() => {});
  }
  if (changes.userLocation || changes.locationOnboardingComplete) {
    loadSettings().then((s) => {
      if (!isFeedLocationConfirmed(s)) {
        abortPickMode();
        if (!statePickerBusy()) setPickerValues(s.userLocation);
        showLocationModal(true);
        showReportEmailModal(false);
        refreshByokBadge(s).catch(() => {});
      }
    }).catch(() => {});
  }
});

function setStatus(msg, isError = false) {
  statusEl.classList.remove('status-info');
  statusEl.textContent = msg || '';
  statusEl.classList.toggle('error', isError);
}

/** Non-error guidance under Moderate (e.g. borrowed key / no BYOK). */
function setInfoStatus(msg) {
  statusEl.classList.remove('error');
  statusEl.classList.add('status-info');
  statusEl.textContent = msg || '';
}

function hideModerateBlockedHint() {
  if (!moderateBlockedHint) return;
  moderateBlockedHint.replaceChildren();
  moderateBlockedHint.classList.add('hidden');
}

function hideNextdoorNavigateDialog() {
  nextdoorNavigateModal?.classList.add('hidden');
  syncMainPanelBlocked();
}

function finishNextdoorNavigateDialog(/** @type {'navigate' | 'cancel'} */ choice) {
  hideNextdoorNavigateDialog();
  const resolve = nextdoorNavigateDialogResolve;
  nextdoorNavigateDialogResolve = null;
  resolve?.(choice);
}

/** @returns {Promise<'navigate' | 'cancel'>} */
function promptNextdoorNavigateDialog() {
  if (!nextdoorNavigateModal) return Promise.resolve('cancel');
  if (nextdoorNavigateModalDesc) {
    nextdoorNavigateModalDesc.textContent = NEXTDOOR_REQUIRED_MSG;
  }
  nextdoorNavigateModal.classList.remove('hidden');
  syncMainPanelBlocked();
  nextdoorNavigateNow?.focus();
  return new Promise((resolve) => {
    nextdoorNavigateDialogResolve = resolve;
  });
}

nextdoorNavigateNow?.addEventListener('click', () => finishNextdoorNavigateDialog('navigate'));
nextdoorNavigateCancel?.addEventListener('click', () => finishNextdoorNavigateDialog('cancel'));
nextdoorNavigateClose?.addEventListener('click', () => finishNextdoorNavigateDialog('cancel'));

trialEndedHistoryYes?.addEventListener('click', () => {
  closeTrialEndedHistoryModal();
  void startEmailReportHistoryFlow().catch((err) => {
    setStatus(err instanceof Error ? err.message : String(err), true);
  });
});
trialEndedHistoryCancel?.addEventListener('click', () => closeTrialEndedHistoryModal());
trialEndedHistoryClose?.addEventListener('click', () => closeTrialEndedHistoryModal());

/** Refresh Moderate when the focused tab changes; keep draft and results (Clear content resets). */
async function syncFocusedTabModerationPolicy() {
  await flushWorkbenchToSession();
  await maybeRestoreWorkbenchIfFieldsEmpty();
  await refreshModerateToolbarButton();
  await syncPasteContentButton();
}

/** @returns {Promise<boolean>} */
async function ensureFocusedNextdoorOrNavigate() {
  if (await isFocusedTabNextdoorInPanelWindow()) return true;
  const choice = await promptNextdoorNavigateDialog();
  if (choice !== 'navigate') return false;
  await openNextdoorNewsFeedForModeration({ force: true });
  await syncFocusedTabModerationPolicy();
  return isFocusedTabNextdoorInPanelWindow();
}

/**
 * @param {HTMLElement} el
 */
function fillSharedPoolTrialEndedContent(el) {
  el.replaceChildren();
  el.append(document.createTextNode(`${sharedPoolLimitExceededMessageBody()} Guide: `));
  const guide = document.createElement('a');
  guide.href = GET_GEMINI_API_KEY_GUIDE_EXTENSION_URL || SHARED_POOL_TRIAL_GEMINI_GUIDE_URL;
  guide.target = '_blank';
  guide.rel = 'noopener noreferrer';
  guide.textContent = SHARED_POOL_TRIAL_GEMINI_GUIDE_URL;
  el.append(guide);
}

function setSharedPoolTrialEndedStatus(el) {
  el.classList.remove('status-info');
  el.classList.add('error');
  fillSharedPoolTrialEndedContent(el);
}

function showSharedPoolTrialEndedUi() {
  if (statusEl) setSharedPoolTrialEndedStatus(statusEl);
  if (moderateBlockedHint) {
    fillSharedPoolTrialEndedContent(moderateBlockedHint);
    moderateBlockedHint.classList.remove('hidden');
    moderateBlockedHint.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } else {
    statusEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function showTrialEndedHistoryModal(show) {
  if (!trialEndedHistoryModal) return;
  trialEndedHistoryModal.classList.toggle('hidden', !show);
  syncMainPanelBlocked();
}

function closeTrialEndedHistoryModal() {
  showTrialEndedHistoryModal(false);
}

async function shouldOfferTrialEndedHistoryPopup() {
  const settings = await loadSettings();
  if (!isFeedLocationConfirmed(settings)) return false;
  if (modal && !modal.classList.contains('hidden')) return false;
  if (hasSavedGeminiKey(settings)) return false;
  if (await canUseSharedPoolForModeration(settings)) return false;
  if (!reportHistoryHasEmailableReports(cachedReportHistory)) return false;
  return true;
}

async function maybeShowTrialEndedHistoryOnPanelOpen() {
  if (!trialEndedHistoryModal || !trialEndedHistoryModal.classList.contains('hidden')) return;
  if (!(await shouldOfferTrialEndedHistoryPopup())) return;
  showTrialEndedHistoryModal(true);
}

/** @type {((choice: 'send' | 'cancel') => void) | null} */
let confirmHistoryEmailResolve = null;

function hideConfirmHistoryEmailModal() {
  confirmHistoryEmailModal?.classList.add('hidden');
  syncMainPanelBlocked();
}

function finishConfirmHistoryEmailDialog(/** @type {'send' | 'cancel'} */ choice) {
  hideConfirmHistoryEmailModal();
  const resolve = confirmHistoryEmailResolve;
  confirmHistoryEmailResolve = null;
  resolve?.(choice);
}

/**
 * @param {{ email: string; reportCount: number }} opts
 * @returns {Promise<'send' | 'cancel'>}
 */
function promptConfirmHistoryEmailModal(opts) {
  if (!confirmHistoryEmailModal) return Promise.resolve('cancel');
  const count = Math.max(0, Math.min(5, Math.floor(Number(opts.reportCount) || 0)));
  const email = String(opts.email || '').trim();
  if (confirmHistoryEmailModalDesc) {
    confirmHistoryEmailModalDesc.textContent =
      `Send ${count} saved moderation report link${count === 1 ? '' : 's'} to ${email}? You can request this email again later from Email my reports.`;
  }
  confirmHistoryEmailModal.classList.remove('hidden');
  syncMainPanelBlocked();
  confirmHistoryEmailSend?.focus();
  return new Promise((resolve) => {
    confirmHistoryEmailResolve = resolve;
  });
}

confirmHistoryEmailSend?.addEventListener('click', () => finishConfirmHistoryEmailDialog('send'));
confirmHistoryEmailCancel?.addEventListener('click', () => finishConfirmHistoryEmailDialog('cancel'));
confirmHistoryEmailClose?.addEventListener('click', () => finishConfirmHistoryEmailDialog('cancel'));

/**
 * @param {string} email
 */
async function sendReportHistoryEmailFlow(email) {
  const settings = await loadSettings();
  const api = resolveSettingsApiConfig(settings, isStoreBuild());
  const apiOrigin = api.apiOrigin;
  if (!apiOrigin) {
    setStatus('API origin not configured.', true);
    return;
  }
  const historyItems = buildHistoryEmailPayloadItems(cachedReportHistory);
  const moderationIds = moderationIdsFromReportHistory(cachedReportHistory);
  if (historyItems.length === 0) {
    setStatus('No saved reports in history to email.', true);
    return;
  }
  const permitted = await ensureHostPermission(apiOrigin);
  if (!permitted) {
    setStatus(
      `Host permission required for ${formatApiProfileUiLabel(api)}. Allow access in Options.`,
      true,
    );
    return;
  }
  const sendCount = Math.max(historyItems.length, moderationIds.length);
  setStatus(`Sending ${sendCount} report${sendCount === 1 ? '' : 's'} to ${email}…`);
  try {
    const sendResult = await postShareReportHistoryEmail(apiOrigin, {
      moderationIds,
      historyItems,
      email,
    });
    if (!sendResult.emailSent) {
      setStatus('Reports could not be emailed (check server Resend config).', true);
      return;
    }
    const count = sendResult.reportCount ?? sendCount;
    const delivered = sendResult.emailedTo || email;
    setStatus(`Trial reports emailed to ${delivered} (${count} report${count === 1 ? '' : 's'}).`);
    await syncPasteContentButton();
  } catch (err) {
    setStatus(err instanceof Error ? err.message : String(err), true);
    await syncPasteContentButton();
  }
}

async function startEmailReportHistoryFlow() {
  const reportCount = buildHistoryEmailPayloadItems(cachedReportHistory).length;
  if (reportCount === 0) {
    setStatus('No saved reports in history to email.', true);
    return;
  }
  const settings = await loadSettings();
  const saved = normalizeReportEmail(settings.reportShareRecipientEmail);
  if (saved && isValidReportEmail(saved)) {
    const choice = await promptConfirmHistoryEmailModal({ email: saved, reportCount });
    if (choice !== 'send') return;
    await sendReportHistoryEmailFlow(saved);
    return;
  }
  pendingEmailReportButton = null;
  applyReportEmailModalMode('sendReportHistory', {
    hasSavedEmail: !!(saved && isValidReportEmail(saved)),
  });
  reportEmailInput.value = settings.reportShareRecipientEmail || '';
  showReportEmailModal(true);
}

/**
 * @param {import('../lib/userSettings.js').ExtensionSettings} [settingsIn]
 */
async function syncPasteContentButton(settingsIn) {
  if (!(pasteContentBtn instanceof HTMLButtonElement)) return;
  const settings = settingsIn || (await loadSettings());
  const trialComplete =
    !hasSavedGeminiKey(settings) && !(await canUseSharedPoolForModeration(settings));
  if (trialComplete) {
    pasteContentBtn.dataset.mode = 'emailHistory';
    pasteContentBtn.textContent = 'Email my reports';
    const hasHistory = reportHistoryHasEmailableReports(cachedReportHistory);
    pasteContentBtn.disabled = !hasHistory;
    pasteContentBtn.title = hasHistory
      ? 'Email your recent moderation reports (you can send again)'
      : 'No saved moderation reports in history to email.';
  } else {
    pasteContentBtn.dataset.mode = 'paste';
    pasteContentBtn.textContent = 'Paste';
    pasteContentBtn.disabled = false;
    pasteContentBtn.title = 'Paste from clipboard';
  }
}

/**
 * @param {import('../lib/userSettings.js').ExtensionSettings} settings
 * @param {boolean} wasOnSharedPool
 * @param {number} usedBefore
 */
async function maybeOfferTrialEndedHistoryAfterModeration(settings, wasOnSharedPool, usedBefore) {
  if (!wasOnSharedPool) return;
  if (usedBefore >= SHARED_POOL_MODERATION_LIMIT) return;
  if (await canUseSharedPoolForModeration(settings)) return;
  await syncPasteContentButton(settings);
  await maybeShowTrialEndedHistoryOnPanelOpen();
}

function setGeminiQuotaHelpStatus(byokWasOn = false) {
  statusEl.classList.remove('status-info');
  statusEl.classList.add('error');
  statusEl.replaceChildren();
  if (byokWasOn) {
    statusEl.append(document.createTextNode(`${byokQuotaWithSharedPoolHint()} `));
  } else {
    statusEl.append(
      document.createTextNode(
        'Gemini API quota exceeded. Try again later. Manage or create a key in ',
      ),
    );
  }
  const link = document.createElement('a');
  link.href = GOOGLE_AI_STUDIO_KEYS_URL;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Google AI Studio';
  statusEl.append(link);
  statusEl.append(document.createTextNode(byokWasOn ? '' : '.'));
}

/**
 * @param {string} message
 * @param {boolean} [noSavedKey]
 */
function setErrorStatus(message, noSavedKey = false) {
  const msg = sanitizeModerationReason(message);
  if (isSharedPoolLimitExceededMessage(msg)) {
    statusEl.classList.remove('error');
    statusEl.classList.add('status-info');
    fillSharedPoolTrialEndedContent(statusEl);
    refreshByokBadge(loadSettings()).catch(() => {});
    return;
  }
  if (noSavedKey && shouldShowSharedPoolStatusForModerationError(msg)) {
    sharedPoolRemainingForUi(loadSettings())
      .then((remaining) => setInfoStatus(sharedPoolActiveStatusMessage(remaining)))
      .catch(() => setInfoStatus(sharedPoolActiveStatusMessage()));
    return;
  }
  if (isGeminiQuotaOrBillingIssue(msg)) {
    setGeminiQuotaHelpStatus();
    return;
  }
  setStatus(msg, true);
}

/** @param {import('../lib/userSettings.js').ExtensionSettings} settings */
async function setNoKeyPostModerationHint(settings) {
  if (hasSavedGeminiKey(settings)) return;
  const remaining = await sharedPoolRemainingForUi(settings);
  setInfoStatus(sharedPoolActiveStatusMessage(remaining));
  await refreshByokBadge(settings);
}

async function currentModerationRequestKey() {
  const settings = await loadSettings();
  return moderationRequestKey(
    contentInput.value.trim(),
    postContextInput.value.trim(),
    analysisSelect.value,
    badWordsCheckbox.checked,
    currentFeedLocationForRequestKey(),
    settings.ragProvider,
  );
}

async function isModerateReadyToPrompt() {
  if (!(moderateBtn instanceof HTMLButtonElement)) return false;
  if (!contentInput.value.trim()) return false;
  if (activeModerationRequestId) return false;
  const key = await currentModerationRequestKey();
  return key !== lastSuccessfulModerationKey;
}

function stopModerateBtnPrompt() {
  moderateBtn?.classList.remove('moderate-toolbar-ready');
}

function updateModerateBtnPrompt() {
  refreshModerateToolbarButton().catch(() => {});
}

/** Scroll so the elapsed timer and Stop control are visible while moderating. */
function scrollModerationProgressIntoView() {
  if (!moderationProgress || moderationProgress.classList.contains('hidden')) return;
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  requestAnimationFrame(() => {
    moderationProgress.scrollIntoView({ block: 'end', behavior });
  });
}

/** Side panel body scroll — results and status live at the bottom. */
function scrollPanelFocusToBottom() {
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  requestAnimationFrame(() => {
    const scrollEl = document.scrollingElement ?? document.documentElement;
    scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior });
  });
}

function onSidePanelPointerEnter() {
  const wasOutside = !sidePanelPointerInside;
  sidePanelPointerInside = true;
  if (!wasOutside || !pendingResultsFocusOnReenter) return;
  scrollPanelFocusToBottom();
  if (activeModerationRequestId == null) {
    pendingResultsFocusOnReenter = false;
  }
}

/** @param {PointerEvent} e */
function onSidePanelPointerLeave(e) {
  if (e.relatedTarget != null) return;
  sidePanelPointerInside = false;
}

function startModerationProgress(timeoutSec) {
  abortPickMode();
  stopModerateBtnPrompt();
  pendingResultsFocusOnReenter = true;
  moderationProgress.classList.remove('hidden');
  scrollModerationProgressIntoView();
  moderationLimit.textContent = `/ ${timeoutSec}s max`;
  moderationElapsed.textContent = '0.0s';
  const started = performance.now();
  if (moderationElapsedTimer) clearInterval(moderationElapsedTimer);
  moderationElapsedTimer = setInterval(() => {
    const sec = (performance.now() - started) / 1000;
    moderationElapsed.textContent = `${sec.toFixed(1)}s`;
  }, 100);
  abortModerateBtn.disabled = false;
  moderateBtn.disabled = true;
  moderateBtn.classList.add('moderate-toolbar-muted');
  moderateBtn.classList.remove('moderate-toolbar-ready');
  syncPickContentButton();
}

function stopModerationProgress() {
  if (moderationElapsedTimer) {
    clearInterval(moderationElapsedTimer);
    moderationElapsedTimer = null;
  }
  moderationProgress.classList.add('hidden');
  activeModerationRequestId = null;
  abortModerateBtn.disabled = true;
  syncPickContentButton();
  moderateBtn.classList.remove('moderate-toolbar-muted');
  refreshModerateToolbarButton().catch(() => {});
}

/**
 * @param {string} label
 * @param {string} bodyId
 * @param {string} plainText
 */
const REVIEW_THIS_REPORT_LABEL = 'Review this report';

/**
 * @param {string} decision
 */
function decisionResultBlock(decision) {
  const text = escapeHtml(decision);
  const cls = decisionClass(decision);
  return `
    <div class="copy-block decision-result-block">
      <div class="copy-block-header">
        <span class="copy-block-label">Decision</span>
      </div>
      <p class="decision ${cls}" id="result-decision">${text}</p>
    </div>
  `;
}

/**
 * @param {string} label
 * @param {string} bodyId
 * @param {string} plainText
 * @param {{ linked?: boolean }} [opts]
 */
function copyBlockSection(label, bodyId, plainText, opts = {}) {
  const linked = Boolean(opts.linked);
  const body = linked ? moderationTextToLinkedHtml(plainText) : escapeHtml(plainText);
  const copyPlain = linked ? stripMarkdownLinksToPlainText(plainText) : String(plainText ?? '');
  const copyDataAttr =
    linked && copyPlain
      ? ` data-copy-plain="${encodeURIComponent(copyPlain)}"`
      : '';
  return `
    <div class="copy-block">
      <div class="copy-block-header">
        <span class="copy-block-label">${escapeHtml(label)}</span>
        <button type="button" class="copy-btn" data-for="${bodyId}" aria-label="Copy ${escapeHtml(label)} to clipboard">Copy</button>
      </div>
      <p class="copy-block-body moderation-linked-prose" id="${bodyId}"${copyDataAttr}>${body}</p>
    </div>
  `;
}

async function copyElementTextToClipboard(elementId, button) {
  const el = document.getElementById(elementId);
  const encoded = el?.getAttribute('data-copy-plain');
  const text = (
    encoded != null ? decodeURIComponent(encoded) : (el?.textContent ?? '')
  ).trim();
  if (!text) {
    setStatus('Nothing to copy.', true);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
  if (button instanceof HTMLButtonElement) {
    const prev = button.textContent;
    button.textContent = 'Copied';
    button.disabled = true;
    setTimeout(() => {
      button.textContent = prev;
      button.disabled = false;
    }, 1500);
  }
}

/**
 * @param {Record<string, unknown>} result
 * @param {string | null} apiOrigin
 * @param {{ reportEmailEnabled: boolean; reportOpenTabEnabled: boolean }} flags
 */
function buildReportActionsHtml(result, apiOrigin, flags) {
  if (!hasSavedReportForActions(result)) {
    return (
      `<p class="muted report-actions-hint">No saved report from the API — <strong>${REVIEW_THIS_REPORT_LABEL}</strong> and report buttons need a stored record. Use <strong>Production</strong> (or local Universal with <code>AUTO_SAVE_TO_DB=true</code> and Supabase), then moderate again.</p>`
    );
  }

  const historyId = normalizeModerationHistoryId(result.moderationHistoryId);
  const reportUrl =
    typeof result.moderationReportUrl === 'string' ? result.moderationReportUrl.trim() : '';
  const openUrl = resolveReportViewUrl({
    apiOrigin,
    moderationHistoryId: historyId,
    moderationReportUrl: reportUrl,
  });
  const canOpen = !!openUrl;
  const canEmail = flags.reportEmailEnabled && historyId;
  const canReview = !!historyId;

  if (!canOpen && !canEmail && !canReview) {
    return (
      '<p class="muted report-actions-hint">Turn on <strong>Email report</strong> under Options → Saved full report if you want email.</p>'
    );
  }

  /**
   * @returns {string}
   */
  function reportHistorySelectHtml() {
    const count = cachedReportHistory.length;
    const disabled = count === 0 ? ' disabled' : '';
    const placeholder = count > 0 ? 'History' : 'History (0)';
    let options = `<option value="" selected>${escapeHtml(placeholder)}</option>`;
    cachedReportHistory.forEach((entry, index) => {
      options += `<option value="${index}">${escapeHtml(formatReportHistoryOptionLabel(entry))}</option>`;
    });
    return `<select class="secondary small-btn report-history-select" aria-label="Recent moderation reports" title="Open one of your last 5 saved reports in a new tab"${disabled}>${options}</select>`;
  }

  const parts = ['<div class="report-actions">'];
  if (canOpen) {
    parts.push(
      '<button type="button" class="secondary small-btn open-report-btn">Open full report</button>',
    );
  }
  if (canEmail) {
    parts.push(
      '<button type="button" class="secondary small-btn email-report-btn">Email report</button>',
    );
  }
  if (canReview) {
    parts.push(
      `<button type="button" class="secondary small-btn review-decision-btn">${REVIEW_THIS_REPORT_LABEL}</button>`,
    );
    parts.push(reportHistorySelectHtml());
    parts.push(
      '<button type="button" class="secondary small-btn options-toggle-btn">Options</button>',
    );
  }
  parts.push('</div>');
  return parts.join('');
}

/**
 * @param {Record<string, unknown>} result
 * @param {string | null | undefined} apiOrigin
 */
/**
 * @param {Record<string, unknown>} result
 * @returns {string | null}
 */
function providerNameFromResult(result) {
  const p = result.provider;
  if (p && typeof p === 'object') {
    const name = /** @type {{ name?: string }} */ (p).name;
    if (typeof name === 'string' && name.trim()) return name.trim();
  }
  if (typeof p === 'string' && p.trim()) return p.trim();
  return null;
}

/**
 * @param {Record<string, unknown>} result
 * @returns {string | null}
 */
function analysisTypeFromResult(result) {
  const fromResult = result.analysisType;
  if (typeof fromResult === 'string' && fromResult.trim()) return fromResult.trim();
  return analysisSelect?.value || null;
}

function rememberReportContext(result, apiOrigin) {
  const historyId = normalizeModerationHistoryId(result.moderationHistoryId);
  const reportUrl =
    typeof result.moderationReportUrl === 'string' ? result.moderationReportUrl.trim() : '';
  const provider = providerNameFromResult(result);
  const analysisType = analysisTypeFromResult(result);
  lastReportContext = {
    moderationHistoryId: historyId,
    moderationReportUrl: reportUrl || null,
    apiOrigin: apiOrigin || null,
    provider,
    analysisType,
  };
  if (historyId || reportUrl) {
    void persistLastModerationContactContext(
      result,
      apiOrigin ?? null,
      historyId,
      reportUrl || null,
      provider,
      analysisType,
    );
  }
}

function syncReviewDecisionThumbButtons() {
  const upSelected = reviewDecisionRating === 1;
  const downSelected = reviewDecisionRating === -1;
  if (reviewDecisionThumbUp instanceof HTMLButtonElement) {
    reviewDecisionThumbUp.classList.toggle('thumb-btn--selected', upSelected);
    reviewDecisionThumbUp.setAttribute('aria-pressed', upSelected ? 'true' : 'false');
  }
  if (reviewDecisionThumbDown instanceof HTMLButtonElement) {
    reviewDecisionThumbDown.classList.toggle('thumb-btn--selected', downSelected);
    reviewDecisionThumbDown.setAttribute('aria-pressed', downSelected ? 'true' : 'false');
  }
}

/**
 * @param {1 | -1 | null} rating
 */
function setReviewDecisionRating(rating) {
  reviewDecisionRating = rating;
  syncReviewDecisionThumbButtons();
}

function setReviewDecisionError(msg) {
  if (!reviewDecisionError) return;
  if (!msg) {
    reviewDecisionError.classList.add('hidden');
    reviewDecisionError.textContent = '';
    return;
  }
  reviewDecisionError.textContent = msg;
  reviewDecisionError.classList.remove('hidden');
}

function setReviewDecisionPreflight(msg) {
  if (!reviewDecisionPreflight) return;
  if (!msg) {
    reviewDecisionPreflight.classList.add('hidden');
    reviewDecisionPreflight.textContent = '';
    return;
  }
  reviewDecisionPreflight.textContent = msg;
  reviewDecisionPreflight.classList.remove('hidden');
}

function updateReviewDecisionCharCount() {
  if (!reviewDecisionCharCount || !reviewDecisionInput) return;
  const n = reviewDecisionInput.value.length;
  reviewDecisionCharCount.textContent = `${n} / 1000`;
}

function showReviewDecisionModal(show) {
  if (!reviewDecisionModal) return;
  reviewDecisionModal.classList.toggle('hidden', !show);
  syncMainPanelBlocked();
  if (show) {
    setReviewDecisionError('');
    updateReviewDecisionCharCount();
    reviewDecisionInput?.focus();
  }
}

function closeReviewDecisionModal() {
  reviewDecisionSubmitBlocked = false;
  setReviewDecisionRating(null);
  setReviewDecisionPreflight('');
  setReviewDecisionError('');
  if (reviewDecisionSend instanceof HTMLButtonElement) {
    reviewDecisionSend.disabled = false;
    reviewDecisionSend.textContent = 'Send it';
  }
  showReviewDecisionModal(false);
}

async function openReviewDecisionModal() {
  const moderationId = lastReportContext.moderationHistoryId;
  const apiOrigin = lastReportContext.apiOrigin;
  if (!moderationId || !apiOrigin) {
    setStatus('No saved report id for feedback.', true);
    return;
  }

  reviewDecisionSubmitBlocked = false;
  setReviewDecisionRating(null);
  setReviewDecisionPreflight('Checking prior feedback…');
  setReviewDecisionError('');
  if (reviewDecisionInput) reviewDecisionInput.value = '';
  showReviewDecisionModal(true);

  try {
    const settings = await loadSettings();
    const permitted = await ensureHostPermission(apiOrigin);
    if (!permitted) {
      const api = resolveApiConfig(settings.envProfileId, settings.customApiOrigin);
      closeReviewDecisionModal();
      setStatus(
        `Host permission required for ${formatApiProfileUiLabel(api)}. Allow access in Options.`,
        true,
      );
      return;
    }

    const status = await fetchFeedbackExists(apiOrigin, moderationId);
    if (status.exists && !status.canSubmitAgain) {
      reviewDecisionSubmitBlocked = true;
      setReviewDecisionPreflight(
        'You already submitted feedback for this report. Open the full report and use Discuss to unlock another submission.',
      );
      if (reviewDecisionSend instanceof HTMLButtonElement) reviewDecisionSend.disabled = true;
    } else if (status.exists && status.canSubmitAgain) {
      setReviewDecisionPreflight('You submitted feedback before; you can send an updated note.');
    } else {
      setReviewDecisionPreflight('');
    }
  } catch (err) {
    setReviewDecisionPreflight('');
    setReviewDecisionError(err instanceof Error ? err.message : String(err));
  }
}

async function sendReviewDecisionFromModal() {
  if (reviewDecisionSubmitBlocked) return;

  const moderationId = lastReportContext.moderationHistoryId;
  const apiOrigin = lastReportContext.apiOrigin;
  if (!moderationId || !apiOrigin) {
    setReviewDecisionError('No saved report id for feedback.');
    return;
  }

  if (reviewDecisionRating !== 1 && reviewDecisionRating !== -1) {
    setReviewDecisionError('Choose thumbs up or thumbs down.');
    return;
  }

  const comment = reviewDecisionInput?.value.trim() ?? '';
  if (!comment) {
    setReviewDecisionError('Leave a message before sending.');
    return;
  }
  if (comment.length > 1000) {
    setReviewDecisionError('Feedback must be 1000 characters or fewer.');
    return;
  }

  const settings = await loadSettings();
  const permitted = await ensureHostPermission(apiOrigin);
  if (!permitted) {
    const api = resolveApiConfig(settings.envProfileId, settings.customApiOrigin);
    setReviewDecisionError(
      `Host permission required for ${formatApiProfileUiLabel(api)}. Grant access in Options.`,
    );
    return;
  }

  if (reviewDecisionSend instanceof HTMLButtonElement) {
    reviewDecisionSend.disabled = true;
    reviewDecisionSend.textContent = 'Sending…';
  }
  setReviewDecisionError('');

  try {
    const feedbackSessionId = await getOrCreateFeedbackSessionId();
    const appVersion = getExtensionVersion();
    const reporterEmail = normalizeReportEmail(settings.reportShareRecipientEmail);
    const reporterForApi =
      reporterEmail && isValidReportEmail(reporterEmail) ? reporterEmail : null;
    await postSubmitFeedback(apiOrigin, {
      moderationId,
      comment,
      feedbackSessionId,
      rating: reviewDecisionRating,
      provider: lastReportContext.provider,
      analysisType: lastReportContext.analysisType,
      appVersion,
      reporterEmail: reporterForApi,
    });
    closeReviewDecisionModal();
    setStatus(
      reporterForApi
        ? `Feedback saved. Your comment is emailed to ${reporterForApi} when you click Email report.`
        : 'Feedback saved on the report. Add a report email in Options, then click Email report to email your comment.',
    );
  } catch (err) {
    setReviewDecisionError(err instanceof Error ? err.message : String(err));
    if (reviewDecisionSend instanceof HTMLButtonElement) {
      reviewDecisionSend.disabled = false;
      reviewDecisionSend.textContent = 'Send it';
    }
  }
}

async function handleOpenReportClick() {
  const viewUrl = resolveReportViewUrl({
    apiOrigin: lastReportContext.apiOrigin,
    moderationHistoryId: lastReportContext.moderationHistoryId,
    moderationReportUrl: lastReportContext.moderationReportUrl,
  });
  if (!viewUrl) {
    setStatus('No full report URL for this result.', true);
    return;
  }
  await chrome.tabs.create({ url: viewUrl });
}

/**
 * @param {EventTarget | null} button
 * @param {string} email
 */
async function sendEmailReportFlow(button, email) {
  const settings = await loadSettings();
  const moderationId = lastReportContext.moderationHistoryId;
  const apiOrigin = lastReportContext.apiOrigin;
  if (!moderationId || !apiOrigin) {
    setStatus('No saved report id for email.', true);
    return;
  }
  const permitted = await ensureHostPermission(apiOrigin);
  if (!permitted) {
    const api = resolveApiConfig(settings.envProfileId, settings.customApiOrigin);
    setStatus(
      `Host permission required for ${formatApiProfileUiLabel(api)}. Allow access in Options.`,
      true,
    );
    return;
  }
  if (button instanceof HTMLButtonElement) {
    button.disabled = true;
    const prev = button.textContent;
    button.textContent = 'Sending…';
    try {
      setStatus(`Sending report to ${email}…`);
      const sendResult = await postShareReportEmail(apiOrigin, { moderationId, email });
      setShareReportEmailStatus(sendResult);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err), true);
    } finally {
      button.disabled = false;
      button.textContent = prev;
    }
    return;
  }
  try {
    setStatus(`Sending report to ${email}…`);
    const sendResult = await postShareReportEmail(apiOrigin, { moderationId, email });
    setShareReportEmailStatus(sendResult);
  } catch (err) {
    setStatus(err instanceof Error ? err.message : String(err), true);
  }
}

async function openEmailReportDialog(button) {
  const settings = await loadSettings();
  const saved = normalizeReportEmail(settings.reportShareRecipientEmail);
  const hasSavedEmail = !!(saved && isValidReportEmail(saved));
  pendingEmailReportButton = button instanceof HTMLButtonElement ? button : null;
  applyReportEmailModalMode('sendReport', { hasSavedEmail });
  reportEmailInput.value = settings.reportShareRecipientEmail || '';
  showReportEmailModal(true);
}

async function handleEmailReportClick(button) {
  const moderationId = lastReportContext.moderationHistoryId;
  const apiOrigin = lastReportContext.apiOrigin;
  if (!moderationId || !apiOrigin) {
    setStatus('No saved report id for email.', true);
    return;
  }
  await openEmailReportDialog(button);
}

/**
 * @param {{ emailSent: boolean; emailedTo: string | null; requestedEmail: string }} sendResult
 */
function setShareReportEmailStatus(sendResult) {
  const requested = sendResult.requestedEmail.trim().toLowerCase();
  const delivered = (sendResult.emailedTo || sendResult.requestedEmail).trim().toLowerCase();
  if (!sendResult.emailSent) {
    setStatus('Report saved but email was not sent (check server Resend config).', true);
    return;
  }
  if (delivered && requested && delivered !== requested) {
    setStatus(
      `Report delivered to ${sendResult.emailedTo} (not ${sendResult.requestedEmail}). Production may use RESEND_REPORT_TO redirect.`,
      true,
    );
    return;
  }
  setStatus(`Report emailed to ${sendResult.emailedTo || sendResult.requestedEmail}.`);
}

resultsEl.addEventListener('click', (e) => {
  const target = /** @type {HTMLElement} */ (e.target);
  const openBtn = target?.closest?.('.open-report-btn');
  if (openBtn && resultsEl.contains(openBtn)) {
    handleOpenReportClick().catch((err) => {
      setStatus(err instanceof Error ? err.message : String(err), true);
    });
    return;
  }
  const emailBtn = target?.closest?.('.email-report-btn');
  if (emailBtn && resultsEl.contains(emailBtn)) {
    handleEmailReportClick(emailBtn).catch((err) => {
      setStatus(err instanceof Error ? err.message : String(err), true);
    });
    return;
  }
  const reviewBtn = target?.closest?.('.review-decision-btn');
  if (reviewBtn && resultsEl.contains(reviewBtn)) {
    openReviewDecisionModal().catch((err) => {
      setStatus(err instanceof Error ? err.message : String(err), true);
    });
    return;
  }
  const btn = target?.closest?.('.copy-btn');
  if (!btn || !resultsEl.contains(btn)) return;
  const forId = btn.getAttribute('data-for');
  if (!forId) return;
  copyElementTextToClipboard(forId, btn).catch((err) => {
    setStatus(err instanceof Error ? err.message : String(err), true);
  });
});

resultsEl.addEventListener('change', (e) => {
  const target = e.target;
  if (!(target instanceof HTMLSelectElement)) return;
  if (!target.classList.contains('report-history-select') || !resultsEl.contains(target)) return;
  const rawIndex = target.value;
  target.value = '';
  if (rawIndex === '') return;
  const index = Number(rawIndex);
  const entry = cachedReportHistory[index];
  if (!entry) {
    setStatus('Report history entry not found.', true);
    return;
  }
  const url = resolveHistoryEntryOpenUrl(entry);
  if (!url) {
    setStatus('Could not open report URL from history.', true);
    return;
  }
  chrome.tabs.create({ url }).catch((err) => {
    setStatus(err instanceof Error ? err.message : String(err), true);
  });
});

/** Scroll the results section into view after new content (side panel body scroll). */
function scrollResultsIntoView() {
  if (!resultsEl || resultsEl.classList.contains('hidden')) return;
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  requestAnimationFrame(() => {
    resultsEl.scrollIntoView({ block: 'start', behavior });
  });
}

/**
 * @param {Record<string, unknown>} result
 * @param {string | null | undefined} apiOrigin
 * @param {{ reportEmailEnabled: boolean; reportOpenTabEnabled: boolean }} flags
 */
function renderResults(result, apiOrigin, flags) {
  rememberReportContext(result, apiOrigin);
  const decision = String(result.decision || 'Unknown');
  const reasonPlain = sanitizeModerationReason(moderationTextForDisplay(result.reason));
  const breakdownPlain = moderationTextForDisplay(result.decisionBreakdown);
  const category = formatReportCategory(result.reportCategory);
  const revisionRaw = String(result.suggestedRevision || '');
  const revisionLinked =
    revisionRaw && revisionRaw !== 'N/A' ? moderationTextToLinkedHtml(revisionRaw) : '';
  const mode = escapeHtml(String(result.moderationMode || ''));
  const contract = escapeHtml(String(result.promptContractId || result.provider?.promptContractId || ''));
  const timings = result.ragTimings;
  let timingLine = '';
  if (timings && typeof timings === 'object') {
    const t = /** @type {{ totalMs?: number; llmMs?: number }} */ (timings);
    timingLine = `<p class="muted">Timings: total ${t.totalMs ?? '—'} ms, LLM ${t.llmMs ?? '—'} ms</p>`;
  }

  const reportActions = buildReportActionsHtml(result, apiOrigin ?? null, flags);
  const geminiHint =
    isModerationFailureResult(result) && isGeminiQuotaOrBillingIssue(reasonPlain)
      ? geminiQuotaResultsHintHtml()
      : '';

  resultsEl.innerHTML = `
    ${reportActions}
    ${decisionResultBlock(decision)}
    ${geminiHint}
    ${copyBlockSection('Reason', 'result-reason', reasonPlain, { linked: true })}
    ${breakdownPlain.trim() ? copyBlockSection('Breakdown', 'result-breakdown', breakdownPlain, { linked: true }) : ''}
    ${category ? `<p><strong>Report category:</strong> ${escapeHtml(category)}</p>` : ''}
    ${
      revisionLinked
        ? `<p class="moderation-linked-prose"><strong>Suggested revision:</strong> ${revisionLinked}</p>`
        : ''
    }
    ${mode ? `<p class="muted">Mode: ${mode}${contract ? ` · ${contract}` : ''}</p>` : ''}
    ${timingLine}
    ${renderContextImpactHtml(result.contextImpact)}
    ${renderRagSourcesFoldHtml(result.ragSources, {
      moderationMode: result.moderationMode,
      moderationResult: result,
    })}
    ${renderGeminiAiDisclaimerAfterRagHtml()}
  `;
  resultsEl.classList.remove('hidden');
  scrollResultsIntoView();
  lastPersistedModerationResult = /** @type {Record<string, unknown>} */ ({ ...result });
  lastPersistedReportFlags = { ...flags };
  scheduleWorkbenchPersist();
}

async function handleModerateButtonClick() {
  const settings = await loadSettings();
  const onNextdoor = await ensureFocusedNextdoorOrNavigate();
  if (!onNextdoor) return;

  if (!hasSavedGeminiKey(settings) && !(await canUseSharedPoolForModeration(settings))) {
    showSharedPoolTrialEndedUi();
    return;
  }

  const content = contentInput.value.trim();
  if (!content) {
    setStatus('Enter content to moderate.', true);
    return;
  }

  const postContext = postContextInput.value.trim();
  const analysisType = analysisSelect.value;
  const badWordsEnabled = badWordsCheckbox.checked;
  const requestKey = moderationRequestKey(
    content,
    postContext,
    analysisType,
    badWordsEnabled,
    resolveStoredUserLocation(settings.userLocation),
    settings.ragProvider,
  );
  if (requestKey === lastSuccessfulModerationKey) {
    setStatus(
      'Already moderated this same text with these settings. Your last decision is in the Results section below—edit content, change analysis, provider, or feed location, or Clear content to run again.',
      true,
    );
    resultsEl.classList.remove('hidden');
    scrollResultsIntoView();
    return;
  }

  setStatus('');
  hideModerateBlockedHint();
  resultsEl.classList.add('hidden');

  const byokActiveForRequest = isByokConfigured(settings);
  if (shouldClearByokWithoutKey(settings)) {
    await saveSettingsPatch({ geminiByokEnabled: false });
  }
  if (!isFeedLocationConfirmed(settings)) {
    setPickerValues(settings.userLocation);
    showLocationModal(true);
    showReportEmailModal(false);
    setStatus('Confirm your feed location first.', true);
    return;
  }

  const api = resolveSettingsApiConfig(settings, isStoreBuild());
  if (!api.apiOrigin) {
    setStatus(apiOriginConfigurationErrorMessage(settings), true);
    return;
  }
  const permitted = await ensureHostPermission(api.apiOrigin);
  if (!permitted) {
    setStatus(
      `Host permission denied for ${formatApiProfileUiLabel(api)}. Allow access in the prompt or Options.`,
      true,
    );
    return;
  }

  const sharedPoolBlock = await sharedPoolModerationBlockMessage(settings);
  if (sharedPoolBlock) {
    showSharedPoolTrialEndedUi();
    await refreshByokBadge(settings);
    return;
  }

  if (!isByokConfigured(settings) && isRecaptchaBridgeFetchInFlight()) {
    setStatus('Verification in progress…', true);
    return;
  }

  /** @type {string | undefined} */
  let recaptchaToken;
  if (!isByokConfigured(settings)) {
    moderateBtn.disabled = true;
    moderateBtn.classList.add('moderate-toolbar-muted');
    moderateBtn.classList.remove('moderate-toolbar-ready');
    setStatus('Verifying…');
    try {
      recaptchaToken = await fetchRecaptchaTokenFromBridge(api.apiOrigin, 'moderate');
    } catch (verifyErr) {
      const msg =
        verifyErr instanceof Error
          ? verifyErr.message
          : 'Verification failed. Click Moderate again.';
      setStatus(msg, true);
      refreshModerateToolbarButton().catch(() => {});
      return;
    }
  }

  const timeoutSec = settings.moderateTimeoutSec;
  const wasOnSharedPool = !hasSavedGeminiKey(settings);
  const usedBefore = wasOnSharedPool ? await getSharedPoolModerationsUsed() : 0;
  const requestId = crypto.randomUUID();
  activeModerationRequestId = requestId;
  startModerationProgress(timeoutSec);
  setStatus('Moderating…');

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'MODERATE',
      requestId,
      payload: {
        content,
        postContext,
        analysisType,
        badWordsEnabled,
        ...(recaptchaToken ? { recaptchaToken } : {}),
      },
    });

    if (!response?.ok) {
      throw new Error(response?.error || 'Unknown error');
    }

    const reportFlags = {
      reportEmailEnabled: settings.reportEmailEnabled,
      reportOpenTabEnabled: settings.reportOpenTabEnabled,
    };
    if (!isModerationFailureResult(response.result) && hasSavedReportForActions(response.result)) {
      const nextHistory = await recordReportHistoryEntry({
        result: response.result,
        apiOrigin: response.meta?.apiOrigin,
      });
      if (nextHistory) cachedReportHistory = nextHistory;
    }
    renderResults(response.result, response.meta?.apiOrigin, reportFlags);
    if (!isModerationFailureResult(response.result)) {
      await persistLastSuccessfulModerationKey(requestKey);
      updateModerateBtnPrompt();
      const settingsAfter = await loadSettings();
      await maybeOfferTrialEndedHistoryAfterModeration(settingsAfter, wasOnSharedPool, usedBefore);
    }
    if (isModerationFailureResult(response.result)) {
      const reason = sanitizeModerationReason(String(response.result?.reason || ''));
      if (byokActiveForRequest && isLikelyGeminiKeyAuthFailure(reason)) {
        setStatus(geminiKeyAuthFailureStatusMessage(), true);
      } else if (isGeminiQuotaOrBillingIssue(reason)) {
        setGeminiQuotaHelpStatus(byokActiveForRequest);
      } else if (
        !byokActiveForRequest &&
        isSharedPoolModerationFailureResult(response.result)
      ) {
        const remaining = await sharedPoolRemainingForUi(settings);
        setInfoStatus(sharedPoolActiveStatusMessage(remaining));
      } else {
        setStatus(moderationFailureStatusMessage(response.result), true);
      }
    } else {
      const savedReport = hasSavedReportForActions(response.result);
      const actionsHtml = buildReportActionsHtml(
        /** @type {Record<string, unknown>} */ (response.result),
        response.meta?.apiOrigin ?? null,
        reportFlags,
      );
      if (!hasSavedGeminiKey(settings)) {
        await setNoKeyPostModerationHint(settings);
      } else if (settings.reportEmailEnabled && !actionsHtml) {
        setStatus(
          savedReport
            ? 'Done. Report actions unavailable for this result.'
            : 'Done. No saved full report from API (use Production with DB save, or check AUTO_SAVE_TO_DB).',
          !savedReport,
        );
      } else if (actionsHtml.includes('review-decision-btn')) {
        setStatus(
          `Done. Report actions are above the decision (${REVIEW_THIS_REPORT_LABEL}, email, or open full report).`,
        );
      } else if (actionsHtml.includes('open-report-btn')) {
        setStatus('Done. Click Open full report above the decision.');
      } else {
        setStatus('Done.');
      }
    }
    if (response.meta?.profileLabel) {
      connectionBadge.textContent = response.meta.profileLabel;
    }
  } catch (err) {
    const noSavedKey = !hasSavedGeminiKey(settings);
    setErrorStatus(err instanceof Error ? err.message : String(err), noSavedKey);
  } finally {
    stopModerationProgress();
  }
}

if (moderateBtn instanceof HTMLButtonElement) {
  moderateBtn.addEventListener('click', () => {
    void handleModerateButtonClick().catch((err) => {
      setStatus(err instanceof Error ? err.message : String(err), true);
    });
  });
}

abortModerateBtn.addEventListener('click', () => {
  if (!activeModerationRequestId) return;
  chrome.runtime.sendMessage({
    type: 'MODERATE_ABORT',
    requestId: activeModerationRequestId,
  });
  setStatus('Stopping…');
});

function clearModerationContentFields() {
  if (pickModeInProgress) {
    abortPickMode({ restoreField: false });
  }
  contentInput.value = '';
  postContextInput.value = '';
  lastPersistedModerationResult = null;
  void persistLastSuccessfulModerationKey(null);
  void clearAllWorkbenchState();
  resultsEl.classList.add('hidden');
  pendingResultsFocusOnReenter = false;
  stopModerateBtnPrompt();
  setStatus('');
  hideModerateBlockedHint();
  updateModerateBtnPrompt();
  syncPickContentButton();
}

clearContentPillBtn?.addEventListener('click', clearModerationContentFields);

/** @typedef {'content' | 'postContext'} CaptureField */

/**
 * @param {CaptureField} field
 * @returns {HTMLTextAreaElement}
 */
function textareaForField(field) {
  return field === 'postContext' ? postContextInput : contentInput;
}

/**
 * @param {CaptureField} field
 */
function clearCaptureField(field) {
  const el = textareaForField(field);
  el.value = '';
  if (field === 'content') {
    lastPersistedModerationResult = null;
    void persistLastSuccessfulModerationKey(null);
    resultsEl.classList.add('hidden');
    stopModerateBtnPrompt();
    scheduleWorkbenchPersist();
  }
}

/**
 * @param {string} text
 * @param {CaptureField} field
 */
function applyCapturedText(text, field) {
  const el = textareaForField(field);
  el.value = text;
  el.focus();
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  el.setSelectionRange(0, 0);
  el.scrollTop = 0;
  setStatus('');
  scheduleWorkbenchPersist();
  void flushWorkbenchToSession();
}

/**
 * Replace field with pick result only (no merge with prior draft).
 * @param {string} text
 * @param {CaptureField} field
 */
function applyPickedText(text, field) {
  clearCaptureField(field);
  applyCapturedText(text, field);
}

/**
 * @param {import('../lib/pendingModerationDraft.js').PendingModerationDraft} draft
 */
function applyPendingDraft(draft) {
  if (draft.content) {
    applyCapturedText(draft.content, draft.field === 'postContext' ? 'postContext' : 'content');
  }
  if (draft.postContext) {
    if (postContextDetails instanceof HTMLDetailsElement) postContextDetails.open = true;
    applyCapturedText(draft.postContext, 'postContext');
  }
}

async function consumePendingDraftOnLoad() {
  const draft = await consumePendingModerationDraft();
  if (draft) applyPendingDraft(draft);
}

/** @type {boolean} */
let pickModeInProgress = false;
/** Bumped when pick is aborted so in-flight START_PICK_MODE responses are ignored. */
let pickRunGeneration = 0;
/** Content box before pick started (restore if pick cancelled without a capture). */
let pickFieldRestoreText = '';
/** @type {number | null} */
let activePickTabId = null;
/** @type {((e: KeyboardEvent) => void) | null} */
let pickEscapeKeyHandler = null;

function attachPickEscapeListener(tabId) {
  detachPickEscapeListener();
  activePickTabId = tabId;
  pickEscapeKeyHandler = (e) => {
    if (e.key !== 'Escape' || !pickModeInProgress) return;
    e.preventDefault();
    e.stopPropagation();
    abortPickMode();
    setStatus('Pick cancelled.');
  };
  document.addEventListener('keydown', pickEscapeKeyHandler, true);
}

function detachPickEscapeListener() {
  if (pickEscapeKeyHandler) {
    document.removeEventListener('keydown', pickEscapeKeyHandler, true);
    pickEscapeKeyHandler = null;
  }
  activePickTabId = null;
}

function endPickModeUi() {
  pickModeInProgress = false;
  detachPickEscapeListener();
  syncPickContentButton();
}

/** Cancel in-page pick and reset side panel button (e.g. factory reset while pick was active). */
function abortPickMode({ restoreField = 'content' } = {}) {
  pickRunGeneration += 1;
  const tabId = activePickTabId;
  endPickModeUi();
  if (restoreField) {
    restorePickFieldIfEmpty(restoreField);
  }
  if (tabId != null) {
    chrome.runtime.sendMessage({ type: 'CANCEL_PICK_MODE', tabId }).catch(() => {});
  }
}

/** Clear orphaned pick overlays (panel idle). Panel may still have activeTab right after open. */
function requestDismissStalePickModes() {
  if (pickModeInProgress) return;
  chrome.runtime.sendMessage({ type: DISMISS_STALE_PICK_MODES }).catch(() => {});
  chrome.tabs
    .query({ lastFocusedWindow: true })
    .then((tabs) =>
      Promise.all(
        tabs.map((tab) =>
          tab.id != null && isReadablePageUrl(tab.url) ? tearDownPickModeOnTab(tab.id) : undefined,
        ),
      ),
    )
    .catch(() => {});
}

/**
 * @param {CaptureField} field
 */
function restorePickFieldIfEmpty(field) {
  const el = textareaForField(field);
  if (!el.value.trim() && pickFieldRestoreText) {
    el.value = pickFieldRestoreText;
    if (field === 'content') updateModerateBtnPrompt();
  }
  pickFieldRestoreText = '';
}

function syncPickContentButton() {
  if (!(pickContentBtn instanceof HTMLButtonElement)) return;
  const pickActive = pickModeInProgress;
  const moderating = activeModerationRequestId != null;
  pickContentBtn.disabled = moderating;
  pickContentBtn.classList.toggle('pick-btn-active', pickActive);
  pickContentBtn.classList.toggle('pick-btn-muted', moderating && !pickActive);
  pickContentBtn.setAttribute('aria-busy', pickActive ? 'true' : 'false');
  pickContentBtn.textContent = pickActive
    ? 'Select text on the page…'
    : 'Click here to select text you want to moderate';
  refreshModerateToolbarButton().catch(() => {});
}

/**
 * @param {CaptureField} field
 */
async function runPickModeForField(field) {
  const settings = await loadSettings();
  if (!isFeedLocationConfirmed(settings)) {
    setStatus('Confirm feed location in the dialog first.', true);
    return;
  }
  if (activeModerationRequestId) {
    setStatus('Wait for moderation to finish.', true);
    return;
  }
  if (pickModeInProgress) {
    setStatus('Already waiting for a click on the page. Click text there or press Esc.', true);
    return;
  }
  const onNextdoor = await ensureFocusedNextdoorOrNavigate();
  if (!onNextdoor) return;

  let tabId;
  try {
    tabId = await prepareTabCaptureFromSidePanel();
  } catch (err) {
    setStatus(err instanceof Error ? err.message : String(err), true);
    return;
  }
  const runId = ++pickRunGeneration;
  pickModeInProgress = true;
  syncPickContentButton();
  hideModerateBlockedHint();
  setStatus(
    'On the page: click on text or drag to select what to capture. Esc cancels (here or on the page).',
  );
  pickFieldRestoreText = textareaForField(field).value;
  attachPickEscapeListener(tabId);
  let response;
  try {
    response = await chrome.runtime.sendMessage({ type: 'START_PICK_MODE', tabId });
  } catch (err) {
    restorePickFieldIfEmpty(field);
    setStatus(err instanceof Error ? err.message : String(err), true);
    endPickModeUi();
    return;
  }
  endPickModeUi();
  if (runId !== pickRunGeneration) {
    restorePickFieldIfEmpty(field);
    return;
  }
  if (!response?.ok) {
    const msg = response?.error || 'Could not capture text.';
    restorePickFieldIfEmpty(field);
    if (msg.includes('cancelled')) {
      setStatus('Pick cancelled. Text in the box is unchanged—you can Moderate or pick again from the post tab.');
      updateModerateBtnPrompt();
      return;
    }
    setStatus(msg, true);
    return;
  }
  if (!response.text) {
    restorePickFieldIfEmpty(field);
    setStatus('Nothing captured.', true);
    return;
  }
  applyPickedText(response.text, field);
  pickFieldRestoreText = '';
  if (field === 'content') updateModerateBtnPrompt();
  else refreshModerateToolbarButton().catch(() => {});
}

function applyContentFromClipboard(text) {
  if (!text.trim()) {
    setStatus('Clipboard is empty.', true);
    return;
  }
  applyCapturedText(text, 'content');
  updateModerateBtnPrompt();
}

contentInput.addEventListener('paste', () => {
  requestAnimationFrame(() => {
    updateModerateBtnPrompt();
    scheduleWorkbenchPersist();
    void flushWorkbenchToSession();
  });
});

contentInput.addEventListener('input', () => {
  updateModerateBtnPrompt();
  mirrorWorkbenchToServiceWorker(collectWorkbenchState());
  scheduleWorkbenchPersist();
});

analysisSelect.addEventListener('change', () => updateModerateBtnPrompt());
badWordsCheckbox.addEventListener('change', () => updateModerateBtnPrompt());
postContextInput.addEventListener('input', () => {
  updateModerateBtnPrompt();
  mirrorWorkbenchToServiceWorker(collectWorkbenchState());
  scheduleWorkbenchPersist();
});

/** Call readText in the same turn as the click — async/await can drop user activation. */
function pasteFromClipboard() {
  setStatus('');
  navigator.clipboard
    .readText()
    .then(applyContentFromClipboard)
    .catch(() => {
      contentInput.focus();
      const inserted = document.execCommand('paste');
      if (!inserted) {
        setStatus('Paste blocked. Reload the extension, then try again or use Ctrl+V in the box.', true);
      }
    });
}

pasteContentBtn.addEventListener('click', () => {
  if (pasteContentBtn instanceof HTMLButtonElement && pasteContentBtn.dataset.mode === 'emailHistory') {
    void startEmailReportHistoryFlow().catch((err) => {
      setStatus(err instanceof Error ? err.message : String(err), true);
    });
    return;
  }
  pasteFromClipboard();
});

pickContentBtn.addEventListener('click', () => {
  if (pickModeInProgress) {
    abortPickMode();
    setStatus('Pick cancelled.');
    return;
  }
  runPickModeForField('content').catch((err) => {
    setStatus(err instanceof Error ? err.message : String(err), true);
    endPickModeUi();
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session') {
    const draftChange = changes[PENDING_DRAFT_SESSION_KEY];
    if (draftChange?.newValue) {
      applyPendingDraft(
        /** @type {import('../lib/pendingModerationDraft.js').PendingModerationDraft} */ (
          draftChange.newValue
        ),
      );
      consumePendingModerationDraft().catch(() => {});
    }
    if (changes[SIDE_PANEL_WORKBENCH_SESSION_KEY]?.newValue) {
      void maybeRestoreWorkbenchIfFieldsEmpty();
    }
    return;
  }
  if (area !== 'local') return;
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === BYOK_CONTINUE_SHARED_POOL) {
    loadSettings()
      .then(async (s) => {
        const remaining = await sharedPoolRemainingForUi(s);
        setInfoStatus(sharedPoolActiveStatusMessage(remaining));
        await refreshByokBadge(s);
      })
      .catch(() => {});
    return false;
  }
  if (message?.type === WORKBENCH_FLUSH_NOW_MESSAGE) {
    void flushWorkbenchToSession().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message?.type === WORKBENCH_APPLY_MESSAGE) {
    applyWorkbenchFromPush(message.record);
    return false;
  }
  if (message?.type === 'ACTIVE_TAB_CHANGED') {
    syncFocusedTabModerationPolicy().catch(() => {});
    return false;
  }
  if (message?.type === EXTENSION_UI_SYNC) {
    if (pickModeInProgress) {
      abortPickMode({ restoreField: false });
    }
    syncSidePanelFromStorage().catch(() => {});
    syncFocusedTabModerationPolicy().catch(() => {});
  }
  return false;
});

connectSidePanelLifecyclePort((msg) => {
  const record = recordFromWorkbenchApplyMessage(msg);
  if (record) applyWorkbenchFromPush(record);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    void flushWorkbenchToSession();
    if (pickModeInProgress) {
      abortPickMode();
      setInfoStatus(
        'Pick paused. Return to the post tab to capture text, or use the text already in the box—Moderate does not require the post tab.',
      );
    }
    return;
  }
  if (document.visibilityState === 'visible') {
    void maybeRestoreWorkbenchIfFieldsEmpty();
    navigateToNextdoorFeedOnPanelOpen().catch(() => {});
    void runAutoModerateOfferCheck();
    requestDismissStalePickModes();
    syncSidePanelFromStorage()
      .then(() => maybeShowTrialEndedHistoryOnPanelOpen())
      .catch(() => {});
    syncFocusedTabModerationPolicy().catch(() => {});
  }
});

document.addEventListener('click', (e) => {
  const optionsToggleBtn =
    e.target instanceof Element ? e.target.closest('.options-toggle-btn') : null;
  if (!optionsToggleBtn) return;
  toggleOptionsPage().catch((err) => {
    setStatus(err instanceof Error ? err.message : String(err), true);
  });
});

byokBadge?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  handleByokBadgeClick().catch((err) => {
    setStatus(err instanceof Error ? err.message : String(err), true);
  });
});

document.documentElement.addEventListener('pointerenter', onSidePanelPointerEnter);
document.documentElement.addEventListener('pointerleave', onSidePanelPointerLeave);

syncMainPanelBlocked();
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'session') return;
  if (changes[PENDING_AUTO_MODERATE_COUNT_SESSION_KEY] || changes[MODERATION_QUEUE_COUNT_SESSION_KEY]) {
    void runAutoModerateOfferCheck();
  }
});
requestDismissStalePickModes();
restoreLastSuccessfulModerationKeyFromSession()
  .then(() => restoreWorkbenchFromSession())
  .then(() => {
    scheduleWorkbenchRestoreRetries();
  })
  .then(() => refreshConnectionBadge())
  .then(async () => {
    const s = await loadSettings();
    const api = resolveSettingsApiConfig(s, isStoreBuild());
    if (!isByokConfigured(s) && api.apiOrigin) {
      warmupRecaptchaBridge(api.apiOrigin);
    }
  })
  .then(() => refreshSharedPoolStatusHint())
  .then(() => refreshCachedReportHistory())
  .then(() => syncPasteContentButton())
  .then(() => maybeShowTrialEndedHistoryOnPanelOpen())
  .then(() => syncFocusedTabModerationPolicy())
  .then(() => syncPickContentButton())
  .then(() => navigateToNextdoorFeedOnPanelOpen())
  .catch(() => {});
consumePendingDraftOnLoad().catch(() => {});

window.addEventListener('beforeunload', () => {
  void flushWorkbenchToSession();
});
initLocationUi().catch((err) => {
  setStatus(err instanceof Error ? err.message : String(err), true);
});
