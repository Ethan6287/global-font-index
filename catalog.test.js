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

test('expanded scripts have native samples and license links',()=>{
 for(const lang of ['阿拉伯文','希伯来文','天城文','泰文','西里尔文']){
  const found=fonts.filter(f=>f.lang===lang);assert.ok(found.length);assert.ok(samples[lang]);
  for(const f of found)assert.ok(f.licenseUrl.endsWith('/OFL.txt'));
 }
});
