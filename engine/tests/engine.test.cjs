const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const testOutput = fs.mkdtempSync(path.join(os.tmpdir(), 'gfi-engine-test-'));
process.env.GFI_OUTPUT_DIR = testOutput;
test.after(() => fs.rmSync(testOutput, {recursive: true, force: true}));
const engine = require('../engine.cjs');
const png = require('../png.cjs');

test('real work editions retain uncertainty and share a deduplicated family', () => {
  const slowRush = engine.search({query: 'The Slow Rush'}).references[0];
  assert.equal(slowRush.typeface, 'Microgramma');
  const force = engine.search({query: 'Space Force'}).references[0];
  assert.equal(force.identification, 'uncertain');
  assert.equal(force.assetStatus, 'not_imported');
  assert.equal(engine.search({query: 'Harbour'}).total, 2);
  assert.equal(engine.search({query: '作品不存在abc'}).total, 0);
});
test('reference-only generation does not silently replace a work typeface', () => {
  const record = engine.search({query: '繁花'}).references[0];
  assert.ok(record);
  assert.equal(engine.generate({title: '动静等观', reference_id: record.id}).status, 'needs_reference_asset');
  assert.throws(() => engine.generate({title: '动静等观', reference_id: 'unknown'}), /Unknown reference/);
});
test('recommendations enforce glyph coverage and report metadata basis', () => {
  const result = engine.recommend({title: '深空回声', brief: '科幻'});
  assert.ok(result.references.some(record => record.title === 'Space Force'));
  assert.ok(result.availableFontSuggestions.length);
  assert.equal(result.imageAnalysis, 'not_available_in_local_engine');
});

test('the animated film Eight Immortals is searchable as a reference record', () => {
  const result = engine.search({query: '八仙', sourced_only: false, limit: 20});
  const record = result.references.find(item => item.title === '八仙！');
  assert.ok(record);
  assert.equal(record.category, 'screen');
  assert.equal(record.generationStatus, 'needs_reference');
  assert.equal(record.assetStatus, 'not_imported');
});

test('curated Chinese film priority editions are searchable before asset import', () => {
  for (const title of ['隐入尘烟', '哪吒之魔童降世', '我不是药神', '阳光灿烂的日子']) {
    const result = engine.search({query: title, sourced_only: false, limit: 20});
    const record = result.references.find(item => item.title === title && item.edition === '华语电影重点海报版次');
    assert.ok(record, title);
    assert.equal(record.assetStatus, 'not_imported');
    assert.ok(record.sources.length >= 1);
  }
});

test('every catalog record receives an automatic asset preparation route', () => {
  const stats = engine.stats();
  assert.equal(stats.assetQueue.total, stats.totalWorksAndEditions);
  assert.ok(stats.assetQueue.extract_reference_samples > 0);
  assert.ok(stats.assetQueue.request_source_asset > 0);
});
test('PNG round trip and checksum reject corrupt input', () => {
  const rgba = Uint8Array.from([255, 20, 10, 0, 20, 30, 40, 201]);
  const bytes = png.encode(2, 1, rgba);
  assert.deepEqual([...png.decode(bytes).alpha], [0, 201]);
  const corrupt = Buffer.from(bytes); corrupt[45] ^= 1;
  assert.throws(() => png.decode(corrupt));
  assert.throws(() => png.decode(Buffer.from('not a PNG')));
});
test('MCP process recovers from malformed messages and preserves tool errors', () => {
  const messages = [
    'invalid-json',
    JSON.stringify({jsonrpc: '2.0', id: 1, method: 'initialize', params: {protocolVersion: '2025-06-18'}}),
    JSON.stringify({jsonrpc: '2.0', method: 'notifications/initialized'}),
    JSON.stringify({jsonrpc: '2.0', id: 2, method: 'tools/list'}),
    JSON.stringify({jsonrpc: '2.0', id: 3, method: 'tools/call', params: {name: 'get_reference', arguments: {id: 'missing'}}}),
    JSON.stringify({jsonrpc: '2.0', id: 4, method: 'tools/call', params: {name: 'reference_stats', arguments: {}}}),
  ];
  const process = spawnSync(global.process.execPath, [path.join(__dirname, '../server.cjs')], {input: messages.join('\n') + '\n', encoding: 'utf8'});
  assert.equal(process.status, 0);
  const responses = process.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.equal(responses.length, 5);
  assert.equal(responses[0].error.code, -32700);
  assert.equal(responses[1].result.protocolVersion, '2025-06-18');
  assert.equal(responses[2].result.tools.length, 10);
  assert.equal(responses[3].result.isError, true);
  assert.ok(responses[4].result.structuredContent.sourcedReferences >= 54);
});
test('installed font generates a transparent title and rejects unavailable characters', () => {
  const result = engine.generate({title: '动静等观', local_font: 'Songti SC'});
  assert.equal(result.status, 'rendered_local_font');
  const image = png.decode(fs.readFileSync(result.output));
  assert.equal(image.width, 384);
  assert.ok(image.alpha.filter(value => value > 0).length > 300);
  assert.ok(image.alpha.filter(value => value === 0).length > image.alpha.length / 4);
  assert.throws(() => engine.generate({title: '动静等观', local_font: 'Fake-Font-Does-Not-Exist'}), /unavailable/);
  assert.throws(() => engine.generate({title: '\u{10ffff}', local_font: 'Songti SC'}), /missing/);
});
test('two supplied reference samples produce labeled candidates for unseen characters', () => {
  const reference = engine.generate({title: '繁花', local_font: 'Songti SC'});
  const imageSource = png.decode(fs.readFileSync(reference.output));
  const fixtureDir = fs.mkdtempSync(path.join(__dirname, 'samples-'));
  test.after(() => fs.rmSync(fixtureDir, {recursive: true, force: true}));
  const samples = {};
  for (const [column, char] of Array.from('繁花').entries()) {
    const pixels = new Uint8Array(96 * 96 * 4);
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      pixels.set([255, 255, 255, imageSource.alpha[y * 192 + column * 96 + x]], (y * 96 + x) * 4);
    }
    samples[char] = path.join(fixtureDir, column + '.png');
    fs.writeFileSync(samples[char], png.encode(96, 96, pixels));
  }
  const result = engine.generate({title: '动静等观', samples});
  assert.equal(result.status, 'experimental_candidate');
  assert.ok(result.characters.every(item => item.method === 'inferred_candidate'));
  const image = png.decode(fs.readFileSync(result.output));
  assert.ok(image.alpha.filter(value => value > 0).length > 300);
  assert.ok(image.alpha.filter(value => value === 0).length > image.alpha.length / 4);
});
test('MCP generation returns both PNG content and structured provenance', () => {
  const {dispatch} = require('../server.cjs');
  const response = dispatch({jsonrpc: '2.0', id: 'generate', method: 'tools/call',
    params: {name: 'generate_title', arguments: {title: '动静等观', local_font: 'Songti SC'}}});
  assert.equal(response.result.structuredContent.status, 'rendered_local_font');
  const image = response.result.content.find(item => item.type === 'image');
  assert.equal(image.mimeType, 'image/png');
  assert.equal(png.decode(Buffer.from(image.data, 'base64')).width, 384);
});
test('a bound work asset can generate without resupplying the font in every call', () => {
  const dir = fs.mkdtempSync(path.join(__dirname, 'samples-bindings-'));
  const previous = process.env.GFI_ASSETS_FILE;
  try {
    const reference = engine.search({query: '繁花'}).references[0];
    const file = path.join(dir, 'bindings.json');
    fs.writeFileSync(file, JSON.stringify({[reference.id]: {local_font: 'Songti SC'}}));
    process.env.GFI_ASSETS_FILE = file;
    assert.equal(engine.getReference(reference.id).generationStatus, 'local_font_configured');
    const result = engine.generate({title: '动静等观', reference_id: reference.id});
    assert.equal(result.status, 'rendered_local_font');
    assert.equal(result.referenceId, reference.id);
    assert.equal(result.referenceTypefaceVerified, false);
  } finally {
    if (previous === undefined) delete process.env.GFI_ASSETS_FILE;
    else process.env.GFI_ASSETS_FILE = previous;
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('registered samples and edition are reused by reference id across MCP calls', () => {
  const {dispatch} = require('../server.cjs');
  const reference = engine.search({query: 'The Slow Rush'}).references[0];
  const response = dispatch({jsonrpc: '2.0', id: 21, method: 'tools/call', params: {
    name: 'register_reference_assets',
    arguments: {reference_id: reference.id, edition: 'Local pipeline test', local_font: 'Songti SC'},
  }});
  assert.equal(response.result.structuredContent.assetStatus, 'configured_local');
  assert.equal(engine.search({query: 'The Slow Rush'}).references[0].generationStatus, 'local_font_configured');
  const title = engine.generate({title: '动静等观', reference_id: reference.id});
  assert.equal(title.referenceEdition, 'Local pipeline test');
  assert.equal(title.referenceTypefaceVerified, false);
  assert.throws(() => engine.registerAssets({reference_id: reference.id, edition: '', local_font: 'Songti SC'}), /edition/);
  assert.throws(() => engine.registerAssets({reference_id: reference.id, edition: 'test', samples: {'繁': '/etc/passwd'}}), /outside/);
});

test('reference image inspection validates file access and title before invoking OCR', () => {
  assert.throws(() => engine.inspectImage({file: '/etc/passwd', title: 'test'}), /outside/);
  assert.throws(() => engine.inspectImage({file: '/etc/passwd', title: ''}), /title/);
});

test('poster coordinates extract the specified glyph and support binding outside the source library', () => {
  const dir = fs.mkdtempSync(path.join(__dirname, 'samples-poster-'));
  test.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  const w=24,h=40, pixels=Buffer.alloc(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=(y*w+x)*4,white=y<20 && (x===6 || (y===8 && x<16));
    pixels.fill(white?255:0,i,i+3);pixels[i+3]=255;
  }
  const file=path.join(dir,'test.png');
  fs.writeFileSync(file,png.encode(w,h,pixels));
  const box={char:'工',x:0,y:0,width:1,height:.5};
  const options={file,foreground:'#ffffff',background:'#000000',boxes:[box]};
  const extraction=engine.extractSamples(options);
  const sample=png.decode(fs.readFileSync(extraction.samples['工']));
  assert.equal(sample.alpha[8*w+10],255);
  assert.equal(sample.alpha[12*w+10],0);
  const reference=engine.search({query:'繁花'}).references[0];
  const prepared=engine.prepareReferenceAsset({reference_id:reference.id,edition:'synthetic one-step test',...options,base_font:'Songti SC'});
  assert.equal(prepared.assetStatus,'configured_local');
  assert.equal(prepared.glyphCount,1);
  engine.registerAssets({reference_id:reference.id,edition:'synthetic test',samples:extraction.samples});
  const generated=engine.generate({title:'工手',reference_id:reference.id});
  assert.equal(generated.width,480);
  assert.deepEqual(generated.characters.map(c=>c.method),['supplied_sample','inferred_candidate']);
  assert.throws(()=>engine.extractSamples({...options,boxes:[{...box,y:.5}]}),/separable/);
  assert.throws(()=>engine.extractSamples({...options,boxes:[{...box,x:.5}]}),/normalized/);
  assert.throws(()=>engine.extractSamples({...options,background:'#ffffff'}),/similar/);
});
