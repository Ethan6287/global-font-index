const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const context = vm.createContext({});
for (let i = 1; i <= 8; i++) {
  const folder = i <= 4 ? 'screen-release' : 'screen-growth';
  const file = fs.existsSync(path.join(root, 'screen-part-' + i + '.js'))
    ? path.join(root, 'screen-part-' + i + '.js') : path.join(root, folder, 'screen-part-' + i + '.js');
  vm.runInContext(fs.readFileSync(file, 'utf8'), context);
}
const evidence = fs.existsSync(path.join(root, 'screen-original-evidence.js'))
  ? path.join(root, 'screen-original-evidence.js') : path.join(root, 'screen-match-fix/screen-original-evidence.js');
vm.runInContext(fs.readFileSync(evidence, 'utf8'), context);
const entries = context.ScreenParts.flat().map(work => {
  const evidence = context.ScreenEvidence.get(work);
  return {
    id: work.id, title: work.title, alternate: work.alternate,
    category: 'screen', edition: [work.year, work.type].filter(Boolean).join(' '),
    language: work.language, languageBasis: work.languageBasis || 'recorded',
    tags: [work.mood, work.genre].filter(Boolean),
    typeface: null, identification: evidence ? 'design_source' : 'pending',
    evidenceScope: evidence ? evidence.kind : 'work_metadata',
    description: evidence ? evidence.summary : '',
    sources: evidence ? evidence.sources : [work.source].filter(Boolean),
    assetStatus: 'not_imported', generationStatus: 'needs_reference',
    styleKey: null,
  };
});
const boards = require(fs.existsSync(path.join(root, 'cover-catalog.js'))
  ? '../cover-catalog.js' : '../cover-release/cover-catalog.js').boards;
for (const [category, board] of Object.entries(boards)) {
  for (const item of board.cases) {
    let record = category === 'screen' && entries.find(entry => entry.title === item.title);
    if (!record) {
      record = {id: category + '-case-' + board.cases.indexOf(item), title: item.title,
        alternate: '', category, language: null, languageBasis: 'unreviewed', tags: [],
        typeface: null, assetStatus: 'not_imported', generationStatus: 'needs_reference'};
      entries.push(record);
    }
    record.edition = item.credit;
    record.identification = 'design_source';
    record.evidenceScope = item.kind;
    record.description = item.note;
    record.sources = [...new Set([...record.sources || [], item.url])];
    record.styleKey = item.style || null;
  }
}
const extra = require('./data/researched.json');
for (const record of extra) {
  // A work can have multiple editions and multiple title treatments.
  entries.push({...record, assetStatus: 'not_imported', generationStatus: 'needs_reference', styleKey: null});
}
const keys = new Set();
for (const record of entries) {
  if (keys.has(record.id)) throw Error('Duplicate reference id ' + record.id);
  keys.add(record.id);
  record.typefaceKey = record.typeface ? record.typeface.normalize('NFKC').trim().toLowerCase() : null;
}

for (const folder of ['collection', 'collection-expanded']) {
  const directory = path.join(__dirname, folder);
  if (!fs.existsSync(directory)) continue;
  for (const file of fs.readdirSync(directory).sort()) {
    if (!file.endsWith('.json') || file.endsWith('-state.json')) continue;
    const rows = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
    for (const row of rows) {
      const existing = entries.find(entry => entry.id === row.id && entry.category === row.category);
      if (existing) {
        existing.images = [...new Set([...(existing.images || []), ...(row.images || [])])];
        existing.isbns = [...new Set([...(existing.isbns || []), ...(row.isbns || [])])];
        existing.languageIds = [...new Set([...(existing.languageIds || []), ...(row.languageIds || [])])];
        if (!existing.language && row.language) existing.language = row.language;
      } else {
        entries.push({...row, id: row.category + '-' + row.id});
      }
    }
  }
}
const unique = [...new Map(entries.map(entry => [entry.id, entry])).values()];
const shards = [];
const directory = path.join(__dirname, 'data/reference-shards');
fs.mkdirSync(directory, {recursive: true});
for (let offset = 0; offset < unique.length; offset += 100) {
  const name = 'reference-shards/' + String(offset / 100).padStart(4, '0') + '.json';
  fs.writeFileSync(path.join(__dirname, 'data', name), JSON.stringify(unique.slice(offset, offset + 100)) + '\n');
  shards.push(name);
}
const catalog = {schemaVersion: 2, shards, targets: {screen: 10000, album: 10000, novel: 10000}};
fs.writeFileSync(path.join(__dirname, 'data/references.json'), JSON.stringify(catalog, null, 2) + '\n');
console.log(JSON.stringify({
  works: unique.length,
  sourcedReferences: unique.filter(record => record.identification !== 'pending').length,
  identifiedTypefaceFamilies: new Set(unique.map(record => record.typefaceKey).filter(Boolean)).size,
  categories: Object.fromEntries(['screen', 'album', 'novel'].map(category => [category, {
    records: unique.filter(record => record.category === category).length,
    chinese: unique.filter(record => record.category === category && record.language === '中文').length,
    linkedWorkImages: unique.filter(record => record.category === category && record.images?.length).length,
  }]))
}));
