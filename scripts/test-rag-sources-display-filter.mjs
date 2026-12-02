import assert from 'node:assert/strict';
import {
  extractCitedGuidelineUrls,
  filterRagSourcesForDisplay,
} from '../lib/ragSourcesDisplayFilter.js';
import { renderRagSourcesFoldHtml } from '../lib/formatters.js';

const URL_23 =
  'https://help.nextdoor.com/s/article/Guideline-2-3-Posting-About-Neighbors?language=en_US';

const sources = [
  { title: '2.3', source: URL_23, preview: 'p' },
  { title: '2.4', source: 'https://help.nextdoor.com/s/article/Guideline-2-4-Harassment-and-Misuse', preview: 'q' },
];

const mod = {
  moderationMode: 'rag',
  guidelineReference: URL_23,
  decisionBreakdown: `[2.3](${URL_23})`,
};

assert.ok(
  extractCitedGuidelineUrls(mod).cited.some((c) => c.url.includes('Guideline-2-3')),
);

const { sources: shown, mode } = filterRagSourcesForDisplay(sources, mod);
assert.equal(mode, 'cited');
assert.equal(shown.length, 1);

const html = renderRagSourcesFoldHtml(sources, { moderationMode: 'rag', moderationResult: mod });
assert.match(html, /Guidelines cited \(1\)/);
assert.match(html, /title="Cited in decision breakdown"/);
assert.doesNotMatch(html, /2\.4/);

console.log('test-rag-sources-display-filter: ok');