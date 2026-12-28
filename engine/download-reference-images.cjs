#!/usr/bin/env node
/* Download publicly linked poster/cover candidates for the asset queue. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const args = process.argv.slice(2);
const value = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const limit = Math.max(1, Math.min(500, Number(value('--limit') || 50)));
const category = value('--category');
const outDir = path.resolve(value('--out') || path.join(__dirname, 'artifacts/reference-images'));
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/asset-queue.json'), 'utf8'));
const allowed = new Set(['commons.wikimedia.org', 'upload.wikimedia.org', 'magazine.mplus.org.hk', 'coverartarchive.org', 'covers.openlibrary.org', 'archive.org']);
const candidates = manifest.queue.filter(item => item.action === 'extract_reference_samples' && (!category || item.category === category));
const report = {schemaVersion: 1, total: Math.min(limit, candidates.length), downloaded: 0, skipped: 0, failed: 0, results: []};
fs.mkdirSync(outDir, {recursive: true});

async function download(item) {
  const source = item.imageCandidates?.find(value => { try { return allowed.has(new URL(value).hostname); } catch { return false; } });
  if (!source) { report.skipped++; report.results.push({referenceId: item.id, status: 'skipped', reason: 'no_allowed_image_source'}); return; }
  try {
    const response = await fetch(source, {redirect: 'follow'});
    if (!response.ok) throw Error('HTTP ' + response.status);
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) throw Error('source_is_not_image');
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 32 * 1024 * 1024) throw Error('image_over_32MB');
    const ext = contentType.includes('png') ? '.png' : contentType.includes('webp') ? '.webp' : '.jpg';
    const file = path.join(outDir, item.id.replace(/[^\p{Letter}\p{Number}\u4e00-\u9fff._-]/gu, '_') + ext);
    fs.writeFileSync(file, bytes, {flag: 'wx'});
    report.downloaded++; report.results.push({referenceId: item.id, status: 'downloaded', file, source, sha256: crypto.createHash('sha256').update(bytes).digest('hex')});
  } catch (error) {
    report.failed++; report.results.push({referenceId: item.id, status: 'error', source, error: error.message});
  }
}

(async () => {
  for (const item of candidates.slice(0, limit)) await download(item);
  const reportFile = path.join(outDir, 'download-report.json');
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({...report, reportFile, results: undefined}));
  if (report.failed) process.exitCode = 1;
})();
