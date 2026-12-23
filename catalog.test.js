const test=require('node:test');
const assert=require('node:assert/strict');
const {fonts,samples,matches,rank}=require('./catalog.js');
test('catalog has unique names and source links',()=>{
 assert.equal(new Set(fonts.map(f=>f.name)).size,fonts.length);
 for(const f of fonts){assert.ok(samples[f.lang]);assert.ok(f.source.startsWith('https://fonts.google.com/specimen/'))}
});
test('search matches aliases, categories and tags',()=>{
 const f=fonts.find(f=>f.name==='Ma Shan Zheng');
 assert.ok(matches(f,'毛笔 武侠','中文'));
 assert.ok(matches(f,'ma shan','书法'));
 assert.equal(matches(f,'毛笔','英文'),false);
 assert.equal(matches(f,'不存在'),false);
 assert.equal(rank(f,'武侠'),1);
});
