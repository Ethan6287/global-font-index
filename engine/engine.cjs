const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const crypto = require('node:crypto');
const png = require('./png.cjs');
const model = require(fs.existsSync(path.join(__dirname, '../cover-release/glyph-model.js'))
  ? '../cover-release/glyph-model.js' : '../glyph-model.js');
const manifest = require('./data/references.json');
const catalog = {entries: manifest.entries || manifest.shards.flatMap(file => require('./data/' + file))};
const fonts = require(fs.existsSync(path.join(__dirname, '../release-v03/catalog.js'))
  ? '../release-v03/catalog.js' : '../catalog.js');
const outputRoot = path.resolve(process.env.GFI_OUTPUT_DIR || path.join(__dirname, 'artifacts'));
const libraryRoot = path.resolve(__dirname, '..', '..');
const readRoots = [libraryRoot, ...(process.env.GFI_LIBRARY_ROOTS || '').split(path.delimiter).filter(Boolean)].map(root => fs.realpathSync(root));

function readFile(file) {
  if (typeof file !== 'string') throw Error('Expected an absolute local file path');
  const resolved = fs.realpathSync(file);
  if (!readRoots.some(root => resolved === root || resolved.startsWith(root + path.sep))) throw Error('File is outside the configured local libraries');
  if (!fs.statSync(resolved).isFile() || fs.statSync(resolved).size > 32 * 1024 * 1024) throw Error('File must be smaller than 32 MB');
  return fs.readFileSync(resolved);
}
function search({query = '', category, limit = 12, sourced_only = true} = {}) {
  if (typeof sourced_only !== 'boolean') throw Error('sourced_only must be a boolean');
  if (typeof query !== 'string' || query.length > 500) throw Error('Invalid query');
  if (category && !['screen', 'album', 'novel'].includes(category)) throw Error('Unknown category');
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw Error('Limit must be 1–50');
  const terms = query.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean);
  const candidates = catalog.entries.filter(record =>
    (!category || record.category === category) && (!sourced_only || record.identification !== 'pending'));
  const results = candidates.map(record => {
    const haystack = [record.title, record.alternate, record.typeface, record.edition, ...record.tags].join(' ').normalize('NFKC').toLowerCase();
    const score = terms.filter(term => haystack.includes(term)).length;
    return {record, score};
  }).filter(entry => !terms.length || entry.score === terms.length).sort((a, b) => b.score - a.score || a.record.id.localeCompare(b.record.id));
  return {total: results.length, references: results.slice(0, limit).map(entry => entry.record)};
}
function assetBindings() {
  const file = process.env.GFI_ASSETS_FILE;
  if (!file) return {};
  const bindings = JSON.parse(readFile(file).toString('utf8'));
  if (!bindings || typeof bindings !== 'object' || Array.isArray(bindings)) throw Error('Invalid asset bindings');
  return bindings;
}
function getReference(id) {
  const record = catalog.entries.find(entry => entry.id === id);
  if (!record) throw Error('Unknown reference id');
  const binding = assetBindings()[id];
  if (!binding) return record;
  return {...record, assetStatus: 'configured_local', generationStatus: binding.local_font ? 'local_font_configured' : 'experimental_samples_configured'};
}
function stats() {
  const entries = catalog.entries;
  return {
    totalWorksAndEditions: entries.length,
    sourcedReferences: entries.filter(entry => entry.identification !== 'pending').length,
    identifiedTypefaceFamilies: new Set(entries.map(entry => entry.typefaceKey).filter(Boolean)).size,
    importedWorkGlyphAssets: entries.filter(entry => entry.assetStatus === 'imported').length,
    categories: Object.fromEntries(['screen', 'album', 'novel'].map(category =>
      [category, entries.filter(entry => entry.category === category).length])),
    generation: {localFonts: true, suppliedSamples: 'experimental', preciseWorkStyleModel: 'not_trained'},
  };
}
function recommend({title, brief = '', category = 'screen', reference_id} = {}) {
  validateTitle(title);
  if (typeof brief !== 'string' || brief.length > 1000) throw Error('Invalid brief');
  const tags = ['科幻', '武侠', '悬疑', '文艺', '历史', '浪漫', '现代', '复古', '迷幻', '恐怖'].filter(tag => brief.includes(tag));
  const references = reference_id ? [getReference(reference_id)] : tags.flatMap(tag => search({query: tag, category}).references);
  const picks = [...new Map(references.map(record => [record.id, record])).values()].slice(0, 6);
  const usableFonts = fonts.fonts.filter(font => {
    const coverage = fonts.checkCoverage(font, title);
    return coverage.known && !coverage.missing.length;
  }).sort((a, b) => tags.filter(tag => b.tags.includes(tag)).length - tags.filter(tag => a.tags.includes(tag)).length).slice(0, 6);
  return {
    title, brief, references: picks,
    availableFontSuggestions: usableFonts.map(font => ({name: font.name, license: font.license, source: font.source})),
    basis: 'reference metadata and font tags; glyph coverage checked',
    generationStatus: picks.length ? 'needs_local_font_or_samples' : 'needs_reference_selection',
    imageAnalysis: 'not_available_in_local_engine',
  };
}
function validateTitle(title) {
  if (typeof title !== 'string' || !title.trim() || Array.from(title).length > 40 || /\s/u.test(title)) throw Error('Use 1–40 non-whitespace characters');
}
function nativeMasks(font, characters) {
  if (typeof font !== 'string' || !font || font.length > 200) throw Error('Invalid local font name');
  const executable = path.resolve(process.env.GFI_MASK_RENDERER || path.join(__dirname, 'bin/native-masks'));
  if (!fs.existsSync(executable)) throw Error('Build the native renderer as described in README.md');
  const run = spawnSync(executable, [], {input: JSON.stringify({font, characters: [...new Set(characters)]}), encoding: 'utf8', timeout: 20000, maxBuffer: 8 * 1024 * 1024});
  if (run.error || run.status !== 0) throw Error(run.stderr?.trim() || 'Local font renderer failed');
  const data = JSON.parse(run.stdout);
  if (data.missing.length) throw Error('Font missing characters: ' + data.missing.join(' '));
  return {font: data.font, masks: Object.fromEntries(Object.entries(data.masks).map(([char, mask]) => [char, Uint8Array.from(mask)]))};
}
function bounds(mask, width, height) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (mask[y * width + x] < 32) continue;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  if (x1 < 0) throw Error('Empty reference glyph');
  return {x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1};
}
function align(sample, scale) {
  const {alpha, width} = sample, box = sample.box;
  const w = Math.max(1, Math.round(box.width * scale)), h = Math.max(1, Math.round(box.height * scale));
  const mask = new Uint8Array(96 * 96), x0 = Math.floor((96 - w) / 2), y0 = Math.floor((96 - h) / 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = box.x + Math.min(box.width - 1, Math.floor(x / w * box.width));
    const sy = box.y + Math.min(box.height - 1, Math.floor(y / h * box.height));
    mask[(y0 + y) * 96 + x0 + x] = alpha[sy * width + sx];
  }
  return mask;
}
function generate({title, reference_id, local_font, samples, base_font = 'Songti SC', color = '#dbad59'} = {}) {
  validateTitle(title);
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw Error('Color must be #RRGGBB');
  const reference = reference_id ? getReference(reference_id) : null;
  if (!local_font && !samples && reference) {
    const binding = assetBindings()[reference.id];
    if (binding) {
      local_font = binding.local_font;
      samples = binding.samples;
      base_font = binding.base_font || base_font;
    }
  }
  if (!local_font && !samples) return {status: 'needs_reference_asset', reference,
    required: 'Provide local_font or samples mapping each known character to an absolute transparent PNG path',
    preciseWorkStyleModel: 'not_trained'};
  if (local_font && samples) throw Error('Select local_font or samples');
  if (samples && (typeof samples !== 'object' || Array.isArray(samples) || !Object.keys(samples).length || Object.keys(samples).length > 12)) throw Error('Provide 1–12 reference samples');
  const chars = Array.from(title);
  const refs = samples ? Object.keys(samples) : [];
  if (refs.some(char => Array.from(char).length !== 1 || /\s/u.test(char))) throw Error('Each sample key must be one character');
  const rendered = nativeMasks(local_font || base_font, [...chars, ...refs]);
  let predictions = chars.map(char => rendered.masks[char]);
  if (samples) {
    const images = refs.map(char => {
      const image = png.decode(readFile(samples[char]));
      return {...image, box: bounds(image.alpha, image.width, image.height)};
    });
    const scales = images.map((image, i) => bounds(rendered.masks[refs[i]], 96, 96).height / image.box.height).sort((a, b) => a - b);
    const scale = Math.min(scales[Math.floor(scales.length / 2)], 84 / Math.max(...images.flatMap(image => [image.box.width, image.box.height])));
    const pairs = images.map((image, i) => [rendered.masks[refs[i]], align(image, scale)]);
    const fitted = model.fit(pairs);
    const known = new Map(refs.map((char, i) => [char, pairs[i][1]]));
    predictions = chars.map(char => known.get(char) || model.predict(rendered.masks[char], fitted));
  }
  const width = 96 * chars.length, rgba = new Uint8Array(width * 96 * 4);
  const rgb = [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16));
  predictions.forEach((mask, column) => {
    mask.forEach((alpha, index) => {
      const pixel = (Math.floor(index / 96) * width + column * 96 + index % 96) * 4;
      rgba.set([...rgb, alpha], pixel);
    });
  });
  const id = crypto.randomUUID();
  fs.mkdirSync(outputRoot, {recursive: true});
  const output = path.join(outputRoot, id + '.png');
  fs.writeFileSync(output, png.encode(width, 96, rgba), {flag: 'wx'});
  const result = {status: samples ? 'experimental_candidate' : 'rendered_local_font', title,
    referenceId: reference?.id || null, referenceEdition: reference?.edition || null,
    font: rendered.font, width, height: 96, output,
    quality: samples ? 'requires_glyph_and_style_review' : 'existing_font_glyphs',
    referenceTypefaceVerified: false, model: samples ? 'experimental_contour_fit' : 'local_font',
    characters: chars.map(char => ({character: char, method: !samples ? 'font_glyph' : refs.includes(char) ? 'supplied_sample' : 'inferred_candidate'}))};
  fs.writeFileSync(path.join(outputRoot, id + '.json'), JSON.stringify(result, null, 2));
  return result;
}
module.exports = {search, getReference, stats, recommend, generate};
