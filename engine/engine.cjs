const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const crypto = require('node:crypto');
const png = require('./png.cjs');
const surface = require('./sample-surface.js');
const model = require(fs.existsSync(path.join(__dirname, '../cover-release/glyph-model.js'))
  ? '../cover-release/glyph-model.js' : '../glyph-model.js');
const manifest = require('./data/references.json');
const catalog = {entries: manifest.entries || manifest.shards.flatMap(file => require('./data/' + file))};
const fonts = require(fs.existsSync(path.join(__dirname, '../release-v03/catalog.js'))
  ? '../release-v03/catalog.js' : '../catalog.js');
const outputRoot = path.resolve(process.env.GFI_OUTPUT_DIR || path.join(__dirname, 'artifacts'));
const libraryRoot = fs.existsSync(path.join(__dirname, '../release-v03'))
  ? path.resolve(__dirname, '..', '..') : path.resolve(__dirname, '..');
const readRoots = [libraryRoot, ...(process.env.GFI_LIBRARY_ROOTS || '').split(path.delimiter).filter(Boolean)].map(root => fs.realpathSync(root));

function readFile(file) {
  if (typeof file !== 'string') throw Error('Expected an absolute local file path');
  const resolved = fs.realpathSync(file);
  const sampleRoot = path.join(fs.existsSync(outputRoot) ? fs.realpathSync(outputRoot) : outputRoot, 'samples');
  if (!readRoots.concat(sampleRoot).some(root => resolved === root || resolved.startsWith(root + path.sep))) throw Error('File is outside the configured local libraries');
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
  return {total: results.length, references: results.slice(0, limit).map(entry => getReference(entry.record.id))};
}
function assetBindings() {
  const file = process.env.GFI_ASSETS_FILE;
  const localFile = path.join(outputRoot, 'bindings.json');
  const local = fs.existsSync(localFile) ? JSON.parse(fs.readFileSync(localFile, 'utf8')) : {};
  if (!file) return local;
  const bindings = {...local, ...JSON.parse(readFile(file).toString('utf8'))};
  if (!bindings || typeof bindings !== 'object' || Array.isArray(bindings)) throw Error('Invalid asset bindings');
  return bindings;
}
function assetQueue({category, action, limit = 50} = {}) {
  if (category && !['screen', 'album', 'novel'].includes(category)) throw Error('Unknown category');
  if (action && !['bind_local_font', 'extract_reference_samples', 'request_source_asset'].includes(action)) throw Error('Unknown asset action');
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw Error('Limit must be 1–200');
  const file = path.join(__dirname, 'data/asset-queue.json');
  if (!fs.existsSync(file)) return {total: 0, summary: {}, items: []};
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const items = data.queue.filter(item => (!category || item.category === category) && (!action || item.action === action));
  return {total: items.length, summary: data.summary, items: items.slice(0, limit)};
}
function getReference(id) {
  const record = catalog.entries.find(entry => entry.id === id);
  if (!record) throw Error('Unknown reference id');
  const binding = assetBindings()[id];
  if (!binding) return record;
  return {...record, assetStatus: 'configured_local', generationStatus: binding.local_font ? 'local_font_configured' : 'experimental_samples_configured',
    assetType: binding.local_font ? 'local_font' : 'glyph_samples', callable: true,
    generationMode: binding.local_font ? 'local_font' : 'sample_transfer'};
}
function stats() {
  const entries = catalog.entries;
  const bindings = assetBindings();
  const queueFile = path.join(__dirname, 'data/asset-queue.json');
  const queue = fs.existsSync(queueFile) ? JSON.parse(fs.readFileSync(queueFile, 'utf8')) : null;
  return {
    totalWorksAndEditions: entries.length,
    sourcedReferences: entries.filter(entry => entry.identification !== 'pending').length,
    identifiedTypefaceFamilies: new Set(entries.map(entry => entry.typefaceKey).filter(Boolean)).size,
    importedWorkGlyphAssets: entries.filter(entry => entry.assetStatus === 'imported').length,
    categories: Object.fromEntries(['screen', 'album', 'novel'].map(category =>
      [category, entries.filter(entry => entry.category === category).length])),
    coverage: Object.fromEntries(['screen', 'album', 'novel'].map(category => {
      const rows = entries.filter(entry => entry.category === category);
      return [category, {
        target: 10000, records: rows.length,
        chineseLabelled: rows.filter(entry => entry.language === '中文').length,
        sourced: rows.filter(entry => entry.identification !== 'pending').length,
        linkedWorkImages: rows.filter(entry => entry.images?.length).length,
        locallyConfigured: rows.filter(entry => bindings[entry.id]).length,
        preciseWorkStyleValidated: 0,
      }];
    })),
    generation: {localFonts: true, suppliedSamples: 'experimental', preciseWorkStyleModel: 'not_trained'},
    assetQueue: queue ? {total: queue.total, ...queue.summary} : {total: 0},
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
  let cell = 96;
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
    const profile = surface.profile(images);
    cell = surface.side;
    predictions = chars.map(char => {
      if (!known.has(char)) return surface.transfer(model.predict(rendered.masks[char], fitted), profile);
      const image = images[refs.indexOf(char)], box = image.box;
      const scale = (cell - 20) / Math.max(box.width, box.height);
      const mask = new Uint8Array(cell * cell);
      for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
        const xx = Math.floor((x - cell / 2) / scale + box.x + box.width / 2);
        const yy = Math.floor((y - cell / 2) / scale + box.y + box.height / 2);
        if (xx >= 0 && yy >= 0 && xx < image.width && yy < image.height) mask[y * cell + x] = image.alpha[yy * image.width + xx];
      }
      return mask;
    });
  }
  const width = cell * chars.length, rgba = new Uint8Array(width * cell * 4);
  const rgb = [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16));
  predictions.forEach((mask, column) => {
    mask.forEach((alpha, index) => {
      const pixel = (Math.floor(index / cell) * width + column * cell + index % cell) * 4;
      rgba.set([...rgb, alpha], pixel);
    });
  });
  const id = crypto.randomUUID();
  fs.mkdirSync(outputRoot, {recursive: true});
  const output = path.join(outputRoot, id + '.png');
  fs.writeFileSync(output, png.encode(width, cell, rgba), {flag: 'wx'});
  const result = {status: samples ? 'experimental_candidate' : 'rendered_local_font', title,
    referenceId: reference?.id || null, referenceEdition: (reference && assetBindings()[reference.id]?.edition) || reference?.edition || null,
    font: rendered.font, width, height: cell, output,
    quality: samples ? 'requires_glyph_and_style_review' : 'existing_font_glyphs',
    referenceTypefaceVerified: false, model: samples ? 'experimental_contour_and_sample_surface' : 'local_font',
    characters: chars.map(char => ({character: char, method: !samples ? 'font_glyph' : refs.includes(char) ? 'supplied_sample' : 'inferred_candidate'}))};
  fs.writeFileSync(path.join(outputRoot, id + '.json'), JSON.stringify(result, null, 2));
  return result;
}
function registerAssets({reference_id, edition, local_font, samples, base_font = 'Songti SC'} = {}) {
  const record = getReference(reference_id);
  if (typeof edition !== 'string' || !edition.trim() || edition.length > 200) throw Error('Specify the actual reference edition');
  if (Boolean(local_font) === Boolean(samples)) throw Error('Provide local_font or samples');
  if (samples) {
    if (typeof samples !== 'object' || Array.isArray(samples) || !Object.keys(samples).length || Object.keys(samples).length > 12) throw Error('Provide 1–12 single-character samples');
    for (const [char, file] of Object.entries(samples)) {
      if (Array.from(char).length !== 1 || /\s/u.test(char)) throw Error('Each sample key must be one character');
      const image = png.decode(readFile(file));
      bounds(image.alpha, image.width, image.height);
    }
    nativeMasks(base_font, Object.keys(samples));
  } else nativeMasks(local_font, Array.from(record.language === '中文' ? '永' : 'A'));
  fs.mkdirSync(outputRoot, {recursive: true});
  const lock = path.join(outputRoot, 'bindings.lock');
  const handle = fs.openSync(lock, 'wx');
  const file = path.join(outputRoot, 'bindings.json');
  try {
    const bindings = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    bindings[reference_id] = {edition, ...(local_font ? {local_font} : {samples, base_font})};
    const temporary = path.join(outputRoot, 'bindings-' + crypto.randomUUID() + '.tmp');
    fs.writeFileSync(temporary, JSON.stringify(bindings, null, 2));
    fs.renameSync(temporary, file);
  } finally {
    fs.closeSync(handle);
    fs.unlinkSync(lock);
  }
  return {referenceId: reference_id, edition, assetStatus: 'configured_local',
    generationStatus: samples ? 'experimental_samples_configured' : 'local_font_configured',
    assetType: samples ? 'glyph_samples' : 'local_font', callable: true,
    generationMode: samples ? 'sample_transfer' : 'local_font', referenceTypefaceVerified: false};
}
function prepareReferenceAsset({reference_id, edition, file, boxes, foreground, background, base_font = 'Songti SC'} = {}) {
  if (typeof file !== 'string' || !file) throw Error('Specify a local poster or cover file');
  const extraction = extractSamples({file, boxes, foreground, background});
  const binding = registerAssets({reference_id, edition, samples: extraction.samples, base_font});
  return {
    ...binding,
    extractionStatus: extraction.status,
    samples: extraction.samples,
    glyphCount: Object.keys(extraction.samples).length,
    reviewRequired: true,
    quality: 'experimental_samples_require_review',
  };
}
function inspectImage({file, title} = {}) {
  if (typeof title !== 'string' || !title.trim() || title.length > 200) throw Error('Specify the title printed in the reference');
  const result = inspectNative(file, false);
  const normalize = value => value.normalize('NFKC').replace(/[\p{Punctuation}\p{Separator}]/gu, '').toLowerCase();
  const wanted = normalize(title);
  const matches = result.regions.filter(region => wanted && normalize(region.text).includes(wanted));
  return {...result, title, titleRegions: matches, status: matches.length ? 'title_region_candidate' : 'needs_manual_selection', glyphStyleVerified: false};
}
function inspectNative(file, pixels) {
  readFile(file);
  const executable = path.resolve(process.env.GFI_IMAGE_INSPECTOR || path.join(__dirname, 'bin/native-inspect'));
  if (!fs.existsSync(executable)) throw Error('Build native-inspect as described in README.md');
  const run = spawnSync(executable, [], {input: JSON.stringify({file, pixels}), encoding: 'utf8', timeout: 60000, maxBuffer: 12 * 1024 * 1024});
  if (run.error || run.status !== 0) throw Error(run.stderr?.trim() || 'Local image inspection failed');
  return JSON.parse(run.stdout);
}
function extractSamples({file, boxes, foreground, background} = {}) {
  if (!Array.isArray(boxes) || !boxes.length || boxes.length > 12) throw Error('Provide 1–12 glyph boxes');
  const chars = new Set();
  for (const box of boxes) {
    if (!box || typeof box.char !== 'string' || Array.from(box.char).length !== 1 || /\s/u.test(box.char) || chars.has(box.char)) throw Error('Label each box with a distinct character');
    chars.add(box.char);
    if (![box.x, box.y, box.width, box.height].every(Number.isFinite) || box.x < 0 || box.y < 0 ||
        box.width <= 0 || box.height <= 0 || box.x + box.width > 1 || box.y + box.height > 1) throw Error('Use normalized top-left glyph boxes');
  }
  const rgb = hex => {
    if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) throw Error('Specify foreground and background as #RRGGBB');
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  };
  const fg = rgb(foreground), bg = rgb(background);
  const direction = fg.map((v, i) => v - bg[i]);
  const contrast = direction.reduce((sum, v) => sum + v * v, 0);
  if (contrast < 900) throw Error('Reference colors are too similar');
  const image = inspectNative(file, true);
  const data = Buffer.from(image.rgba, 'base64');
  const candidates = boxes.map(box => {
    const left = Math.floor(box.x * image.width), top = Math.floor(box.y * image.height);
    const width = Math.ceil((box.x + box.width) * image.width) - left;
    const height = Math.ceil((box.y + box.height) * image.height) - top;
    const rgba = Buffer.alloc(width * height * 4, 255);
    let ink = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const p = ((top + y) * image.width + left + x) * 4;
      const opacity = data[p + 3] / 255;
      let projection = 0;
      for (let k = 0; k < 3; k++) projection += (data[p + k] - opacity * bg[k]) * direction[k];
      const alpha = Math.round(255 * Math.max(0, Math.min(opacity, (projection / contrast - .24 * opacity) * 2.5)));
      rgba[(y * width + x) * 4 + 3] = alpha;
      if (alpha >= 32) ink++;
    }
    if (!ink || ink === width * height) throw Error('Box lacks separable ink and background: ' + box.char);
    return [box.char, png.encode(width, height, rgba)];
  });
  const dir = path.join(outputRoot, 'samples', crypto.randomUUID());
  fs.mkdirSync(dir, {recursive: true});
  const samples = {};
  for (const [i, [char, bytes]] of candidates.entries()) {
    const destination = path.join(dir, i + '.png');
    fs.writeFileSync(destination, bytes, {flag: 'wx'});
    samples[char] = destination;
  }
  return {status: 'review_extracted_samples', samples, boxes, foreground, background, glyphStyleVerified: false};
}
module.exports = {search, getReference, stats, assetQueue, recommend, generate, registerAssets, prepareReferenceAsset, inspectImage, extractSamples};
