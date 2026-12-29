const test = require('node:test');
const assert = require('node:assert/strict');
global.FontCatalog = require('./catalog.js');
const profiles = require('./reference-profiles.js');

test('reference profiles resolve the Anora title to a script family', () => {
  const profile = profiles.find('Anora');
  assert.equal(profile.id, 'anora');
  const fonts = profiles.resolve(profile, FontCatalog.fonts, 'Anora', '英文');
  assert.deepEqual(fonts.slice(0, 3).map(font => font.name), ['Dancing Script', 'Pacifico', 'Lobster Two']);
});

test('Chinese reference profiles keep a usable CJK fallback', () => {
  const profile = profiles.find('阿诺拉');
  const fonts = profiles.resolve(profile, FontCatalog.fonts, '动静等观', '中文');
  assert.ok(fonts.length > 0);
  assert.ok(fonts.every(font => !FontCatalog.checkCoverage(font, '动静等观').missing.length));
});
