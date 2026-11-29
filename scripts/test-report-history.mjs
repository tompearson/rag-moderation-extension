import assert from 'node:assert/strict';
import {
  REPORT_HISTORY_MAX_ITEMS,
  addReportHistoryEntry,
  buildReportHistoryEntry,
  formatReportHistoryOptionLabel,
  parseReportHistoryList,
  resolveHistoryEntryOpenUrl,
  isHttpUrl,
  moderationIdsFromReportHistory,
  reportHistoryHasEmailableReports,
  parseModerationIdFromViewUrl,
  buildHistoryEmailPayloadItems,
} from '../lib/reportHistory.js';

const savedResult = {
  decision: 'Remove',
  moderationHistoryId: 'mh-abc',
  moderationReportUrl: 'https://api.example.com/api/moderation-history/mh-abc',
};

const entry = buildReportHistoryEntry({
  result: savedResult,
  apiOrigin: 'https://api.example.com',
  savedAt: Date.UTC(2026, 10, 29, 21, 25),
});
assert.ok(entry);
assert.equal(entry.id, 'mh-abc');
assert.equal(entry.decision, 'Remove');
assert.ok(isHttpUrl(entry.url));
assert.ok(!entry.url.includes('_t='));

assert.equal(
  buildReportHistoryEntry({ result: { decision: 'Keep' }, apiOrigin: 'https://x.com' }),
  null,
  'no saved report',
);

let list = [];
list = addReportHistoryEntry(list, /** @type {NonNullable<typeof entry>} */ (entry));
assert.equal(list.length, 1);

const entry2 = buildReportHistoryEntry({
  result: {
    decision: 'Keep',
    moderationHistoryId: 'mh-2',
    moderationReportUrl: 'https://api.example.com/api/moderation-history/mh-2',
  },
  apiOrigin: 'https://api.example.com',
  savedAt: Date.UTC(2026, 10, 28, 12, 0),
});
assert.ok(entry2);
list = addReportHistoryEntry(list, entry2);
assert.equal(list.length, 2);
assert.equal(list[0].id, 'mh-2');

const entryDup = buildReportHistoryEntry({
  result: savedResult,
  apiOrigin: 'https://api.example.com',
  savedAt: Date.UTC(2026, 10, 30, 9, 0),
});
assert.ok(entryDup);
list = addReportHistoryEntry(list, entryDup);
assert.equal(list.length, 2, 'dedupe same id');
assert.equal(list[0].id, 'mh-abc');

for (let i = 0; i < 8; i++) {
  const e = buildReportHistoryEntry({
    result: {
      decision: 'Maybe',
      moderationHistoryId: `mh-${i + 10}`,
      moderationReportUrl: `https://api.example.com/api/moderation-history/mh-${i + 10}`,
    },
    apiOrigin: 'https://api.example.com',
    savedAt: Date.UTC(2026, 10, 20 + i, 12, 0),
  });
  assert.ok(e);
  list = addReportHistoryEntry(list, e);
}
assert.equal(list.length, REPORT_HISTORY_MAX_ITEMS);

const parsed = parseReportHistoryList([
  { id: 'a', url: 'javascript:alert(1)', decision: 'Remove', savedAt: 1 },
  { id: 'b', url: 'https://ok.test/r/1', decision: 'keep', savedAt: 2 },
  'not-an-object',
]);
assert.equal(parsed.length, 1);
assert.equal(parsed[0].decision, 'Keep');

const label = formatReportHistoryOptionLabel(
  /** @type {NonNullable<typeof entry>} */ (entry),
  Date.UTC(2026, 10, 29, 22, 0),
);
assert.match(label, /Remove$/);
assert.doesNotMatch(label, /javascript|post content/i);

const openUrl = resolveHistoryEntryOpenUrl(parsed[0]);
assert.ok(openUrl && isHttpUrl(openUrl));

const uuid = '11111111-1111-4111-8111-111111111111';
const viewUrl = `https://www.airesearchdog.net/api/get-reports?action=view&id=${uuid}&layout=email`;
assert.equal(parseModerationIdFromViewUrl(viewUrl), uuid);

const historySample = [
  { moderationHistoryId: 'mh-1', id: 'mh-1', url: 'https://x.test', decision: 'Keep', savedAt: 1 },
  {
    moderationHistoryId: null,
    id: uuid,
    url: viewUrl,
    decision: 'Remove',
    savedAt: 2,
  },
];
assert.deepEqual(moderationIdsFromReportHistory(historySample), ['mh-1', uuid]);
assert.equal(reportHistoryHasEmailableReports(historySample), true);
assert.equal(buildHistoryEmailPayloadItems(historySample).length, 2);
assert.equal(reportHistoryHasEmailableReports([]), false);

console.log('test-report-history.mjs: ok');