import assert from 'node:assert/strict';
import {
  WORKBENCH_SCHEMA_VERSION,
  WORKBENCH_MAX_FIELD_CHARS,
  WORKBENCH_MAX_RAG_SOURCES,
  buildWorkbenchRecord,
  parseWorkbenchRecord,
  capWorkbenchText,
  cloneModerationResultForStorage,
  workbenchRecordHasPayload,
} from '../lib/sidePanelWorkbench.js';

const baseState = {
  content: 'Hello neighbors',
  postContext: 'Thread about block party',
  lastReportContext: {
    moderationHistoryId: 'mh-1',
    moderationReportUrl: 'https://example.com/r/1',
    apiOrigin: 'https://api.example.com',
    provider: 'rag',
    analysisType: 'quick',
  },
  moderationResult: { decision: 'Keep', reason: 'Friendly invite' },
  reportFlags: { reportEmailEnabled: true, reportOpenTabEnabled: true },
  lastSuccessfulModerationKey: 'key-abc',
};

const record = buildWorkbenchRecord(baseState);
assert.equal(record.v, WORKBENCH_SCHEMA_VERSION);
assert.equal(record.content, baseState.content);
assert.equal(record.lastSuccessfulModerationKey, 'key-abc');
assert.equal(record.moderationResult?.decision, 'Keep');

const roundTrip = parseWorkbenchRecord(record);
assert.ok(roundTrip);
assert.equal(roundTrip.content, record.content);
assert.equal(roundTrip.postContext, record.postContext);
assert.equal(roundTrip.lastReportContext.moderationHistoryId, 'mh-1');

assert.equal(parseWorkbenchRecord({ v: 99, content: 'x' }), null, 'wrong schema version');

const long = 'x'.repeat(WORKBENCH_MAX_FIELD_CHARS + 500);
assert.equal(capWorkbenchText(long).length, WORKBENCH_MAX_FIELD_CHARS);

const manySources = {
  ragSources: Array.from({ length: WORKBENCH_MAX_RAG_SOURCES + 10 }, (_, i) => ({ id: i })),
};
const trimmed = cloneModerationResultForStorage(manySources);
assert.equal(trimmed?.ragSources?.length, WORKBENCH_MAX_RAG_SOURCES);

const capped = buildWorkbenchRecord({
  ...baseState,
  content: long,
  postContext: long,
});
assert.equal(capped.content.length, WORKBENCH_MAX_FIELD_CHARS);
assert.equal(capped.postContext.length, WORKBENCH_MAX_FIELD_CHARS);

const empty = buildWorkbenchRecord({
  ...baseState,
  content: '',
  postContext: '',
  moderationResult: null,
});
assert.equal(workbenchRecordHasPayload(empty), false);
assert.equal(workbenchRecordHasPayload(record), true);

console.log('OK — side panel workbench tests passed');