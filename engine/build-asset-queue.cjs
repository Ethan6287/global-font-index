const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/references.json'), 'utf8'));
const records = manifest.shards.flatMap(file => JSON.parse(fs.readFileSync(path.join(root, 'data', file), 'utf8')));
const catalog = require('../catalog.js');

function key(value) {
  return typeof value === 'string' ? value.normalize('NFKC').trim().toLowerCase() : '';
}

const knownFonts = new Map(catalog.fonts.map(font => [key(font.name), font]));
const aliases = new Map([
  ['eurostile / microgramma', 'Microgramma'],
  ['microgramma', 'Microgramma'],
]);

function plan(record) {
  const typeface = key(record.typeface);
  const localFont = knownFonts.get(typeface) || knownFonts.get(key(aliases.get(typeface)));
  if (localFont) return {
    action: 'bind_local_font',
    assetType: 'licensed_font_candidate',
    callable: true,
    reason: 'catalog_font_matches_identified_typeface',
    localFont: localFont.name,
    license: localFont.license,
  };
  if (record.images?.length) return {
    action: 'extract_reference_samples',
    assetType: 'glyph_samples_pending',
    callable: false,
    reason: record.typeface ? 'identified_typeface_needs_license_or_local_file' : 'poster_or_cover_image_available',
    imageCandidates: record.images.slice(0, 3),
  };
  return {
    action: 'request_source_asset',
    assetType: 'metadata_only',
    callable: false,
    reason: record.typeface ? 'identified_typeface_needs_license_or_local_file' : 'no_image_or_font_asset',
    imageCandidates: [],
  };
}

const queue = records.map(record => {
  const next = plan(record);
  const priority = record.identification !== 'pending' ? 0 : record.category === 'screen' && record.language === '中文' ? 1 : 2;
  return {
    id: record.id,
    title: record.title,
    category: record.category,
    edition: record.edition || '',
    language: record.language || '',
    typeface: record.typeface || null,
    assetStatus: record.assetStatus || 'not_imported',
    generationStatus: record.generationStatus || 'needs_reference',
    priority,
    ...next,
  };
}).sort((a, b) => a.priority - b.priority || a.category.localeCompare(b.category) || a.title.localeCompare(b.title));

const summary = Object.fromEntries(['bind_local_font', 'extract_reference_samples', 'request_source_asset'].map(action => [
  action, queue.filter(item => item.action === action).length,
]));
const output = {schemaVersion: 1, generatedAt: new Date().toISOString(), total: queue.length, summary, queue};
fs.writeFileSync(path.join(root, 'data/asset-queue.json'), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({total: output.total, summary}));
