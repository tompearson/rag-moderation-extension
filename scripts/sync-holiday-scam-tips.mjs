#!/usr/bin/env node
/**
 * Render docs/HOLIDAY_SCAM_TIPS.md → Universal public/extension/holiday-scam-tips.html
 * Copy docs/assets/Holiday_Scam_Tips.pdf → Universal public/extension/downloads/
 * Also add /extension/holiday-scam-tips → .html redirect in Moderation-Tool-Universal vercel.json (first deploy only).
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderExtensionGuideHtml } from './lib/extension-guide-html.mjs';

const extRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const universalDir = resolve(
  process.env.SYNC_UNIVERSAL_DIR ||
    join(extRoot, '..', 'community-moderation-tool', 'Moderation-Tool-Universal'),
);
const mdPath = join(extRoot, 'docs', 'HOLIDAY_SCAM_TIPS.md');
const pdfSrc = join(extRoot, 'docs', 'assets', 'Holiday_Scam_Tips.pdf');
const pdfName = 'Holiday_Scam_Tips.pdf';
const outDir = join(universalDir, 'public', 'extension');
const downloadsDir = join(outDir, 'downloads');
const outPath = join(outDir, 'holiday-scam-tips.html');
const pdfDest = join(downloadsDir, pdfName);

function preprocessMarkdown(raw) {
  return raw.replace(/^## Related guides \{#related\}/m, '## Related guides');
}

function postprocessBodyHtml(html) {
  return html.replace(/<h2>Related guides<\/h2>/, '<h2 id="related">Related guides</h2>');
}

mkdirSync(downloadsDir, { recursive: true });
copyFileSync(pdfSrc, pdfDest);

const markdown = readFileSync(mdPath, 'utf8');
const html = renderExtensionGuideHtml({
  pageTitle: 'Holiday scam tips — RAG Moderation Assistant',
  footerText: 'RAG Moderation Assistant — community safety advisory',
  pagePath: '/extension/holiday-scam-tips',
  showGuideNav: false,
  markdown,
  preprocessMarkdown,
  postprocessBodyHtml,
});

mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, html, 'utf8');
console.log(`Wrote ${outPath}`);
console.log(`Wrote ${pdfDest}`);