const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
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
  assert.equal(responses[2].result.tools.length, 5);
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
