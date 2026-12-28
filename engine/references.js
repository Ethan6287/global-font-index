(async function () {
  const by = id => document.getElementById(id);
  const cache = new Map();
  let manifest, limit = 24, revision = 0;
  function make(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function safeUrl(value, image = false) {
    try {
      const url = new URL(value);
      if (!['https:', 'http:'].includes(url.protocol)) return null;
      if (image && !['commons.wikimedia.org', 'upload.wikimedia.org', 'magazine.mplus.org.hk', 'coverartarchive.org', 'covers.openlibrary.org', 'archive.org'].includes(url.hostname)) return null;
      url.protocol = 'https:';
      return url.href;
    } catch { return null; }
  }
  async function shard(file) {
    if (!cache.has(file)) cache.set(file, fetch('data/' + file).then(response => {
      if (!response.ok) throw Error('目录分片加载失败');
      return response.json();
    }).catch(error => { cache.delete(file); throw error; }));
    return cache.get(file);
  }
  async function render() {
    const current = ++revision, category = by('category').value;
    const query = by('query').value.trim().normalize('NFKC').toLowerCase();
    try {
    const groupsIndex = await Promise.all(manifest.indexes[category].map(shard));
    if (current !== revision) return;
    const records = groupsIndex.flat().filter(record => record.category === category &&
      (!by('chinese').checked || record.language === '中文') &&
      (!by('withImage').checked || record.hasImage) &&
      (!by('sourced').checked || record.sourced) &&
      [record.title, record.alternate, record.typeface].join(' ').normalize('NFKC').toLowerCase().includes(query));
    const counts = manifest.coverage[category];
    by('coverage').textContent = '作品记录 ' + counts.records + ' · 中文标注 ' + counts.chinese +
      ' · 有图片链接 ' + counts.linkedImages + ' · 有设计或字体出处 ' + counts.sourced + ' · 目标 10,000';
    by('status').textContent = '正在加载匹配结果…';
      const selected = records.slice(0, limit);
      const files = [...new Set(selected.map(record => record.shard))];
      const groups = await Promise.all(files.map(shard));
      if (current !== revision) return;
      const map = new Map(groups.flat().map(record => [record.id, record]));
      by('grid').replaceChildren();
      for (const item of selected) {
        const record = map.get(item.id);
        const card = make('article');
        card.append(make('h2', record.title), make('p', record.edition));
        const label = make('p', record.typeface ? '资料识别字体 · ' + record.typeface : '字标字体待核实');
        label.className = 'badge';
        card.append(label, make('p', record.description));
        const actions = make('div'); actions.className = 'actions';
        for (const [i, source] of (record.sources || []).entries()) {
          const url = safeUrl(source);
          if (!url) continue;
          const link = make('a', '出处 ' + (i + 1));
          link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
          actions.append(link);
        }
        const image = record.images?.map(url => safeUrl(url, true)).find(Boolean);
        if (image) {
          const preview = make('button', '查看作品图片'); preview.type = 'button';
          preview.onclick = () => {
            const picture = make('img'); picture.alt = record.title + '作品图片 · 版本及字标待核实';
            picture.referrerPolicy = 'no-referrer';
            picture.onerror = () => { picture.replaceWith(make('p', '图片未能加载，可打开出处查看。')); };
            picture.src = image; card.append(picture); preview.disabled = true;
          };
          actions.append(preview);
        }
        const studio = make('a', '用这部作品制作标题');
        studio.href = '../lettering-extractor.html?' + new URLSearchParams({ref:record.id, shard:item.shard});
        actions.append(studio);
        card.append(actions, make('p', '新字推导需先提取参考字样'));
        by('grid').append(card);
      }
      by('status').textContent = '显示 ' + selected.length + ' / ' + records.length + ' 条。作品图片中的字标、具体版次和可生成能力需逐条核实。';
      by('more').hidden = limit >= records.length;
    } catch (error) {
      if (current === revision) by('status').textContent = error.message + '，请重试。';
    }
  }
  try {
    manifest = await shard('references.json');
    for (const id of ['category', 'chinese', 'withImage', 'sourced']) by(id).onchange = () => { limit = 24; render(); };
    by('query').oninput = () => { limit = 24; render(); };
    by('more').onclick = () => { limit += 24; render(); };
    await render();
  } catch (error) { by('status').textContent = error.message; }
})();
