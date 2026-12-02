/**
 * Display-time filter: show ragSources that match URLs cited in moderation prose.
 * Mirror of Moderation-Tool-Universal/utils/ragSourcesDisplayFilter.js
 */

import { normalizeMarkdownLinkTarget } from './linkify.js';

const HELP_HOST_RE = /^https?:\/\/help\.nextdoor\.com\//i;
const MARKDOWN_LINK_PATTERN = /\\?\[([^\]]+)\]\\?\(([^)\s)]+)\)/g;
const BARE_HELP_URL_PATTERN =
  /https?:\/\/help\.nextdoor\.com\/[^\s)\]<>"']+/gi;

/**
 * @param {string | null | undefined} text
 * @returns {{ url: string; linkText?: string }[]}
 */
function extractUrlsFromText(text) {
  if (!text || typeof text !== 'string') return [];
  const seen = new Set();
  const out = [];

  const add = (rawUrl, linkText) => {
    const normalized = normalizeMarkdownLinkTarget(rawUrl);
    if (!normalized || !HELP_HOST_RE.test(normalized)) return;
    if (seen.has(normalized)) return;
    seen.add(normalized);
    out.push({ url: normalized, linkText: linkText?.trim() || undefined });
  };

  let m;
  const mdRe = new RegExp(MARKDOWN_LINK_PATTERN.source, MARKDOWN_LINK_PATTERN.flags);
  while ((m = mdRe.exec(text)) !== null) {
    add(m[2], m[1]);
  }

  const bareRe = new RegExp(BARE_HELP_URL_PATTERN.source, BARE_HELP_URL_PATTERN.flags);
  while ((m = bareRe.exec(text)) !== null) {
    add(m[0]);
  }

  return out;
}

/**
 * @param {string | null | undefined} url
 */
function articleSlugFromUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const idx = url.indexOf('/s/article/');
  if (idx === -1) return '';
  const slug = url.slice(idx + '/s/article/'.length).split('?')[0].split('#')[0];
  return slug || '';
}

function titleFromSlug(slug) {
  if (!slug) return 'Guideline';
  return slug.replace(/-/g, ' ').trim() || 'Guideline';
}

/**
 * @param {unknown} moderationResult
 * @returns {{ primary: string; cited: { url: string; linkText?: string }[] }}
 */
export function extractCitedGuidelineUrls(moderationResult) {
  const mr = moderationResult && typeof moderationResult === 'object' ? moderationResult : {};
  const primaryRaw =
    mr.guidelineReference ?? mr.GuidelineReference ?? '';
  const primary = primaryRaw
    ? normalizeMarkdownLinkTarget(String(primaryRaw))
    : '';

  const breakdown =
    mr.decisionBreakdown ?? mr['decision-breakdown'] ?? '';
  const reason = mr.reason ?? '';

  const cited = [];
  const seen = new Set();

  const push = (entry) => {
    if (!entry?.url || seen.has(entry.url)) return;
    seen.add(entry.url);
    cited.push(entry);
  };

  for (const entry of extractUrlsFromText(breakdown)) {
    push(entry);
  }
  for (const entry of extractUrlsFromText(reason)) {
    push(entry);
  }
  if (primary && HELP_HOST_RE.test(primary) && !seen.has(primary)) {
    cited.unshift({ url: primary });
  } else if (primary && HELP_HOST_RE.test(primary)) {
    const i = cited.findIndex((c) => c.url === primary);
    if (i > 0) {
      const [p] = cited.splice(i, 1);
      cited.unshift(p);
    }
  }

  return { primary, cited };
}

/**
 * @param {unknown} source
 */
function sourceNormalized(source) {
  const s = source && typeof source === 'object' ? source : {};
  const raw = s.source ?? s.Source ?? '';
  return raw ? normalizeMarkdownLinkTarget(String(raw)) : '';
}

/**
 * @param {Array<unknown>|null|undefined} ragSources
 * @param {unknown} moderationResult
 * @returns {{ sources: Array<{ title?: string; source?: string; preview?: string; matchedTags?: string[] }>; mode: 'cited' | 'retrieved' }}
 */
export function filterRagSourcesForDisplay(ragSources, moderationResult) {
  const list = Array.isArray(ragSources)
    ? ragSources.filter((s) => s && (s.title || s.source || s.preview))
    : [];

  if (!list.length) {
    return { sources: [], mode: 'retrieved' };
  }

  const { primary, cited } = extractCitedGuidelineUrls(moderationResult);

  if (!cited.length) {
    return { sources: list, mode: 'retrieved' };
  }

  const byUrl = new Map();
  for (const item of list) {
    const key = sourceNormalized(item);
    if (key) byUrl.set(key, item);
  }

  const ordered = [];
  for (const url of buildOrderUrls(primary, cited)) {
    const hit = byUrl.get(url);
    if (hit) ordered.push(hit);
  }

  if (ordered.length) {
    return { sources: ordered, mode: 'cited' };
  }

  const synthetic = [];
  for (const { url, linkText } of cited) {
    const hit = byUrl.get(url);
    if (hit) {
      synthetic.push(hit);
      continue;
    }
    const slug = articleSlugFromUrl(url);
    synthetic.push({
      title: linkText || titleFromSlug(slug),
      source: url,
      preview: '',
    });
  }

  return { sources: synthetic, mode: 'cited' };
}

/**
 * @param {string} primary
 * @param {{ url: string }[]} cited
 */
function buildOrderUrls(primary, cited) {
  const orderUrls = [];
  if (primary && HELP_HOST_RE.test(primary)) {
    orderUrls.push(primary);
  }
  for (const c of cited) {
    if (!orderUrls.includes(c.url)) orderUrls.push(c.url);
  }
  return orderUrls;
}