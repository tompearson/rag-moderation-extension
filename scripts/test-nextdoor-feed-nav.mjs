import assert from 'node:assert/strict';
import {
  NEXTDOOR_NEWS_FEED_URL,
  isNextdoorHost,
  isNextdoorModerationFeedUrl,
  isNextdoorNewsFeedUrl,
  pickNewsFeedOpenPlan,
  shouldAutoOpenNextdoorNewsFeed,
  shouldNavigateTabToNewsFeed,
} from '../lib/nextdoorFeedNav.js';
import { NEXTDOOR_REASONS_FOR_REPORTING_URL } from '../lib/nextdoorHelpUrls.js';

assert.equal(NEXTDOOR_NEWS_FEED_URL, 'https://nextdoor.com/news_feed/');

assert.equal(isNextdoorHost('https://nextdoor.com/p/123'), true);
assert.equal(isNextdoorHost('https://www.nextdoor.com/'), true);
assert.equal(isNextdoorHost('https://example.com/'), false);

assert.equal(isNextdoorNewsFeedUrl('https://nextdoor.com/news_feed'), true);
assert.equal(isNextdoorNewsFeedUrl('https://nextdoor.com/news_feed/'), true);
assert.equal(isNextdoorNewsFeedUrl('https://nextdoor.com/p/abc'), false);

assert.equal(isNextdoorModerationFeedUrl('https://nextdoor.com/moderation_feed/'), true);
assert.equal(isNextdoorModerationFeedUrl('https://nextdoor.com/news_feed/'), false);

assert.equal(shouldNavigateTabToNewsFeed('https://nextdoor.com/news_feed/'), false);
assert.equal(shouldNavigateTabToNewsFeed('https://nextdoor.com/moderation_feed/'), false);
assert.equal(shouldNavigateTabToNewsFeed('https://nextdoor.com/for_sale_and_free/'), true);
assert.equal(shouldNavigateTabToNewsFeed('https://nextdoor.com/p/abc'), true);
assert.equal(shouldNavigateTabToNewsFeed('https://www.google.com/'), true);
assert.equal(shouldNavigateTabToNewsFeed('chrome://newtab'), false);

assert.equal(shouldAutoOpenNextdoorNewsFeed('https://nextdoor.com/news_feed/'), false);
assert.equal(shouldAutoOpenNextdoorNewsFeed('https://nextdoor.com/for_sale_and_free/'), false);
assert.equal(shouldAutoOpenNextdoorNewsFeed('https://nextdoor.com/p/abc'), false);
assert.equal(shouldAutoOpenNextdoorNewsFeed('https://www.google.com/'), true);
assert.equal(shouldAutoOpenNextdoorNewsFeed('chrome://newtab'), false);

const windowId = 1;
assert.deepEqual(
  pickNewsFeedOpenPlan(
    [{ id: 7, url: 'https://nextdoor.com/news_feed/', active: true, windowId }],
    windowId,
  ),
  { kind: 'already', tabId: 7, windowId },
);
assert.deepEqual(
  pickNewsFeedOpenPlan(
    [
      { id: 1, url: 'https://mail.google.com/', active: true, windowId },
      { id: 8, url: 'https://nextdoor.com/news_feed/', active: false, windowId },
    ],
    windowId,
  ),
  { kind: 'already', tabId: 8, windowId },
);
assert.deepEqual(
  pickNewsFeedOpenPlan(
    [{ id: 3, url: 'https://nextdoor.com/moderation_feed/', active: true, windowId }],
    windowId,
  ),
  { kind: 'already', tabId: 3, windowId },
);
assert.deepEqual(
  pickNewsFeedOpenPlan(
    [
      { id: 1, url: 'https://mail.google.com/', active: true, windowId },
      { id: 9, url: 'https://nextdoor.com/news_feed/', active: true, windowId: 2 },
    ],
    windowId,
  ),
  { kind: 'already', tabId: 9, windowId: 2 },
);
assert.deepEqual(
  pickNewsFeedOpenPlan([{ id: 1, url: 'https://mail.google.com/', active: true, windowId }], windowId),
  { kind: 'create' },
);

assert.equal(
  NEXTDOOR_REASONS_FOR_REPORTING_URL,
  'https://help.nextdoor.com/s/article/reasons-for-reporting-content?language=en_US',
);

console.log('OK — nextdoor feed nav tests passed');