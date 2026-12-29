(function (root) {
  // Internal reference profiles. They are used by the matcher and never rendered
  // as a public work catalogue.
  const profiles = [
    {
      id: 'anora', aliases: ['anora', '阿诺拉'], mood: '浪漫',
      families: ['Dancing Script', 'Pacifico', 'Lobster Two', 'Zeyada', 'Caveat'],
      cjkFamilies: ['Ma Shan Zheng', 'Zhi Mang Xing', 'Long Cang'],
      color: '#ef5371', shadow: '0 0 14px #f4a0b4aa, 0 2px 5px #160b12aa',
      layout: { x: 50, y: 72, align: 'center', size: 1.02, tracking: 0.2 },
      tags: ['浪漫', '手写', '复古', '电影', '海报'],
    },
    {
      id: 'blossoms', aliases: ['繁花'], mood: '文艺',
      families: ['ZCOOL XiaoWei', 'Noto Serif SC'],
      cjkFamilies: ['ZCOOL XiaoWei', 'Noto Serif SC'],
      color: '#dbad59', shadow: '0 2px 7px #000b',
      layout: { x: 50, y: 68, align: 'center', size: .92, tracking: 1.2 },
      tags: ['文艺', '历史', '衬线', '影视', '海报'],
    },
    {
      id: 'ink-cinema', aliases: ['一代宗师', '卧虎藏龙', '英雄'], mood: '武侠',
      families: ['Ma Shan Zheng', 'Zhi Mang Xing', 'Liu Jian Mao Cao', 'Long Cang'],
      cjkFamilies: ['Ma Shan Zheng', 'Zhi Mang Xing', 'Liu Jian Mao Cao', 'Long Cang'],
      color: '#f1d59d', shadow: '0 2px 8px #000d',
      layout: { x: 50, y: 68, align: 'center', size: .95, tracking: .8 },
      tags: ['武侠', '书法', '历史', '影视', '海报'],
    },
  ];
  const normalize = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[\s:：·'’“”"-]/g, '');
  function find(title) {
    const key = normalize(title);
    if (!key) return null;
    return profiles.find(profile => normalize(profile.id) === key || profile.aliases.some(alias => normalize(alias) === key)) || null;
  }
  function resolve(profile, fonts, text, language) {
    if (!profile) return [];
    const ordered = language === '中文' || /[\p{Script=Han}]/u.test(text || '')
      ? [...profile.cjkFamilies, ...profile.families]
      : [...profile.families, ...profile.cjkFamilies];
    const seen = new Set();
    return ordered.map(name => fonts.find(font => font.name === name)).filter(font => {
      if (!font || seen.has(font.name)) return false;
      seen.add(font.name);
      const cover = root.FontCatalog.checkCoverage(font, text || root.FontCatalog.sampleFor(font));
      return cover.known && !cover.missing.length;
    });
  }
  root.GfiReferenceProfiles = { profiles, find, resolve };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GfiReferenceProfiles;
})(globalThis);
