(function (root) {
  // Work records become callable style recipes here. They are references for
  // style abstraction, not distributed copies of an original wordmark.
  const families = {
    ink: { mood: '书法', cjk: ['Ma Shan Zheng', 'Liu Jian Mao Cao', 'Zhi Mang Xing', 'Long Cang'], latin: ['Cormorant Garamond', 'EB Garamond'], color: '#eee7d6', layout: { x: 50, y: 68, align: 'center', size: .95, tracking: .8 }, tags: ['书法', '笔势'] },
    seal: { mood: '历史', cjk: ['Noto Serif SC', 'ZCOOL XiaoWei', 'Noto Serif TC'], latin: ['Cinzel', 'Old Standard TT'], color: '#e1bd7f', layout: { x: 50, y: 68, align: 'center', size: .94, tracking: 1.1 }, tags: ['宋体', '历史', '金色'] },
    song: { mood: '文艺', cjk: ['ZCOOL XiaoWei', 'Noto Serif SC', 'Noto Serif TC', 'LXGW WenKai TC'], latin: ['Cormorant Garamond', 'Playfair Display', 'EB Garamond'], color: '#e7dbca', layout: { x: 50, y: 70, align: 'center', size: .92, tracking: 1.2 }, tags: ['衬线', '留白', '文艺'] },
    bold: { mood: '动作', cjk: ['ZCOOL QingKe HuangYou', 'WDXL Lubrifont SC', 'Noto Sans SC', 'ZCOOL KuaiLe'], latin: ['Bebas Neue', 'Oswald', 'Anton'], color: '#f1d1a0', layout: { x: 50, y: 72, align: 'center', size: 1.02, tracking: .6 }, tags: ['粗体', '醒目', '动感'] },
    grid: { mood: '科幻', cjk: ['WDXL Lubrifont SC', 'Noto Sans SC', 'Noto Sans TC'], latin: ['Space Grotesk', 'Orbitron', 'Oxanium'], color: '#dceaf7', layout: { x: 50, y: 28, align: 'center', size: .88, tracking: 2.2 }, tags: ['几何', '科技', '冷色'] },
    playful: { mood: '喜剧', cjk: ['ZCOOL KuaiLe', 'ZCOOL QingKe HuangYou', 'WDXL Lubrifont SC'], latin: ['Bangers', 'Righteous', 'Changa One'], color: '#f4d58f', layout: { x: 50, y: 70, align: 'center', size: 1.03, tracking: .4 }, tags: ['展示', '轻快', '圆润'] },
    roman: { mood: '经典', cjk: ['Noto Serif SC', 'ZCOOL XiaoWei'], latin: ['Cinzel', 'Old Standard TT', 'EB Garamond'], color: '#e1bd7f', layout: { x: 50, y: 70, align: 'center', size: .94, tracking: 2 }, tags: ['罗马', '史诗', '庄重'] },
    classic: { mood: '经典', cjk: ['Noto Serif SC', 'ZCOOL XiaoWei', 'Noto Serif TC'], latin: ['Cormorant Garamond', 'EB Garamond', 'Libre Baskerville'], color: '#e8d4ab', layout: { x: 50, y: 70, align: 'center', size: .9, tracking: 1.4 }, tags: ['古典', '克制', '衬线'] },
    editorial: { mood: '浪漫', cjk: ['Noto Serif SC', 'ZCOOL XiaoWei', 'LXGW WenKai TC'], latin: ['Playfair Display', 'Bodoni Moda', 'Instrument Serif'], color: '#f0d3bb', layout: { x: 50, y: 72, align: 'center', size: .88, tracking: 1.5 }, tags: ['高对比', '编辑', '浪漫'] },
    condensed: { mood: '悬疑', cjk: ['Noto Sans SC', 'WDXL Lubrifont SC', 'ZCOOL QingKe HuangYou'], latin: ['Bebas Neue', 'Oswald', 'Anton'], color: '#d9cfbd', layout: { x: 50, y: 28, align: 'center', size: .88, tracking: .9 }, tags: ['窄体', '紧凑', '悬疑'] },
    ornate: { mood: '奇幻', cjk: ['ZCOOL XiaoWei', 'Ma Shan Zheng', 'Noto Serif SC'], latin: ['Cinzel Decorative', 'Cinzel', 'Uncial Antiqua'], color: '#e4c998', layout: { x: 50, y: 70, align: 'center', size: .9, tracking: 1.5 }, tags: ['装饰', '奇幻', '金色'] },
    script: { mood: '浪漫', cjk: ['Ma Shan Zheng', 'Zhi Mang Xing', 'Long Cang'], latin: ['Dancing Script', 'Pacifico', 'Lobster Two', 'Caveat'], color: '#f0d3bb', layout: { x: 50, y: 72, align: 'center', size: 1, tracking: .2 }, tags: ['手写', '连笔', '浪漫'] },
    pop: { mood: '喜剧', cjk: ['ZCOOL KuaiLe', 'WDXL Lubrifont SC', 'Noto Sans SC'], latin: ['Bangers', 'Righteous', 'Changa One'], color: '#f4d58f', layout: { x: 50, y: 68, align: 'center', size: 1.02, tracking: .7 }, tags: ['海报', '流行', '醒目'] },
    mono: { mood: '科幻', cjk: ['Noto Sans SC', 'WDXL Lubrifont SC'], latin: ['IBM Plex Mono', 'Share Tech Mono', 'Roboto Mono'], color: '#dceaf7', layout: { x: 50, y: 30, align: 'center', size: .86, tracking: 1.8 }, tags: ['等宽', '信息', '现代'] },
  };
  const moodVariant = { 书法: 'ink', 武侠: 'ink', 奇幻: 'ornate', 历史: 'seal', 古装: 'seal', 文艺: 'song', 浪漫: 'editorial', 爱情: 'editorial', 科幻: 'grid', 悬疑: 'condensed', 惊悚: 'condensed', 犯罪: 'condensed', 动作: 'bold', 喜剧: 'playful', 现代: 'grid', 经典: 'classic' };
  const explicit = [
    { id: 'anora', aliases: ['anora', '阿诺拉'], key: 'script', mood: '浪漫', assetUrls: root.GfiReferenceAssets?.['阿诺拉'] || [] },
    { id: 'blossoms', aliases: ['繁花'], key: 'song', mood: '文艺', assetUrls: root.GfiReferenceAssets?.['繁花'] || [] },
    { id: 'ink-cinema', aliases: ['一代宗师', '卧虎藏龙', '英雄'], key: 'ink', mood: '武侠' },
  ];
  const normalize = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[\s:：·'’“”"《》()（）!！?,，。\-]/g, '');
  const explicitByKey = new Map(explicit.flatMap(item => item.aliases.map(alias => [normalize(alias), item])));
  const generated = new Map();
  function records() {
    const screen = (root.ScreenParts || []).flatMap(part => Array.isArray(part) ? part : []);
    const indexed = (root.GfiReferenceIndex || []).map((item, index) => ({
      id: 'index-' + index, title: item[0], alternate: item[1], category: item[2], language: item[3],
      mood: item[2] === 'album' ? '现代' : item[2] === 'novel' ? '文艺' : '', internalIndex: true,
    }));
    const seen = new Set();
    return [...screen, ...indexed].filter(record => { const key = normalize(record.title); if (!key || seen.has(key)) return false; seen.add(key); return true; });
  }
  function keyFor(record) {
    const mood = String(record.mood || record.genre || '');
    const match = Object.keys(moodVariant).find(key => mood.includes(key));
    if (match) return moodVariant[match];
    if (record.category === 'album') return record.language === '中文' ? 'bold' : 'editorial';
    if (record.category === 'novel') return record.language === '中文' ? 'song' : 'classic';
    return record.language === '中文' ? 'song' : 'classic';
  }
  function build(record, key = keyFor(record)) {
    const base = families[key] || families.song;
    const preferred = [record.substitute, ...(record.alternatives || [])].filter(Boolean);
    const profile = {
      id: 'work:' + record.id, aliases: [record.title, record.alternate].filter(Boolean), mood: record.mood || base.mood, key,
      families: [...new Set([...preferred, ...base.latin])], cjkFamilies: [...new Set([...preferred, ...base.cjk])],
      color: record.color || base.color, shadow: '0 2px 8px #000b', layout: { ...base.layout },
      tags: [...new Set([...(record.genre || '').split(/[ ·/]+/), ...base.tags])], sourceRecord: record,
      callable: true, generationMode: 'style_abstraction', rightsStatus: record.rights?.status || 'reference', internalIndex: Boolean(record.internalIndex), assetUrls: record.assetUrls || root.GfiReferenceAssets?.[record.title] || [],
    };
    generated.set(normalize(record.title), profile); if (record.alternate) generated.set(normalize(record.alternate), profile);
    return profile;
  }
  function find(title) {
    const key = normalize(title); if (!key) return null;
    const direct = explicitByKey.get(key);
    if (direct) {
      const assetUrls = direct.assetUrls || direct.aliases.flatMap(alias => root.GfiReferenceAssets?.[alias] || []);
      const profile = build({ id: direct.id, title: direct.aliases[0], language: /[\p{Script=Han}]/u.test(direct.aliases[0]) ? '中文' : '英文', mood: direct.mood, assetUrls }, direct.key);
      profile.id = direct.id; profile.aliases = direct.aliases; profile.explicit = true;
      return profile;
    }
    if (generated.has(key)) return generated.get(key);
    const record = records().find(item => [item.title, item.alternate].some(value => normalize(value) === key));
    if (record) return build(record);
    const fuzzy = records().find(item => [item.title, item.alternate].some(value => { const normalized = normalize(value); return normalized.length > 2 && (normalized.includes(key) || key.includes(normalized)); }));
    return fuzzy ? build(fuzzy) : null;
  }
  function resolve(profile, fonts, text, language) {
    if (!profile) return [];
    const ordered = language === '中文' || /[\p{Script=Han}]/u.test(text || '') ? [...profile.cjkFamilies, ...profile.families] : [...profile.families, ...profile.cjkFamilies];
    const seen = new Set();
    return ordered.map(name => fonts.find(font => font.name === name)).filter(font => {
      if (!font || seen.has(font.name)) return false; seen.add(font.name);
      const cover = root.FontCatalog.checkCoverage(font, text || root.FontCatalog.sampleFor(font));
      return cover.known && !cover.missing.length;
    });
  }
  function count() { return new Set(records().map(item => item.id)).size + explicit.length; }
  root.GfiReferenceProfiles = { profiles: explicit, families, find, resolve, count, records };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GfiReferenceProfiles;
})(globalThis);
