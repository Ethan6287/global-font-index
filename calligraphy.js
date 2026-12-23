(function () {
  const by = id => document.getElementById(id);
  const make = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const categories = {
    '篆书': ['线条匀整，字形多取纵势。古文字与现代汉字并非逐字对应。', ['Ma Shan Zheng','Noto Serif SC']],
    '隶书': ['横势舒展，留意横画与转折。', ['ZCOOL XiaoWei','Noto Serif SC']],
    '魏碑': ['北朝碑刻书风多见方折与峻厚点画。', ['Noto Serif TC','ZCOOL XiaoWei']],
    '楷书': ['点画分明，结构平正，可用于庄重标题。', ['LXGW WenKai TC','Iansui','Ma Shan Zheng']],
    '行书': ['笔势连贯，适合有流动感的标题。', ['Ma Shan Zheng','Long Cang','LXGW WenKai TC']],
    '草书': ['连绵省变较多，标题需留意可读性。', ['Liu Jian Mao Cao','Zhi Mang Xing']],
    '古籍刻本风格': ['观察刻印字形、版面与宋体笔画。', ['Noto Serif SC','Noto Serif TC','Cactus Classical Serif']]
  };
  const importedKey = 'gfi-calligraphy-references-v1';
  const specialistSources = {
    '篆书': ['霞鹜篆书项目', 'https://github.com/lxgw/LxgwSeal'],
    '隶书': ['曹全碑隶书研究项目 · 使用前核实许可', 'https://github.com/MY1L/CoQuBeLi'],
    '魏碑': ['华康魏碑体授权信息', 'https://www.dynacw.com.cn/product/product_download_detail.aspx?fid=219']
  };
  let imported = [];
  try { imported = JSON.parse(localStorage.getItem(importedKey) || '[]'); } catch {}
  if (!Array.isArray(imported)) imported = [];
  const original = globalThis.CalligraphyCatalog || [];
  let category = '全部', limit = 24, chosen = null, localFace = null, activeFont = null, fontVersion = 0, fontLoaded = false;
  const all = () => [...original, ...imported];
  const button = (label, fn) => { const b = make('button', label); b.type = 'button'; b.onclick = fn; return b; };
  function sourceLink(label, url) {
    const a = make('a', label); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
  }
  function status(s) { by('callStatus').textContent = s; }
  function tabs() {
    const root = by('callTabs'); root.replaceChildren();
    for (const name of ['全部', ...Object.keys(categories), '待细分']) {
      const b = button(name, () => { category = name; limit = 24; tabs(); render(); renderFonts(); });
      b.setAttribute('aria-pressed', String(category === name)); root.append(b);
    }
  }
  function filtered() {
    const q = by('callSearch').value.trim().toLowerCase();
    return all().filter(r => (category === '全部' || r.scripts.includes(category)) &&
      (!by('callOpenOnly').checked || !!r.image) &&
      (!q || [r.title,r.originalTitle,r.artist,r.date,r.period,...r.scripts].join(' ').toLowerCase().includes(q)));
  }
  function render() {
    const list = filtered(), root = by('callGrid'); root.replaceChildren();
    if (category !== '全部') list.sort((a,b) => Number(!!b.featured) - Number(!!a.featured));
    by('callCount').textContent = '显示 ' + Math.min(limit,list.length) + ' / ' + list.length + ' 条参考';
    by('callDescription').textContent = categories[category]?.[0] || '按书体浏览馆藏资料。分类依据馆藏标题及资料，部分条目仍待细分。';
    for (const r of list.slice(0,limit)) {
      const card = make('article', undefined, 'card callCard');
      if (r.featured) card.append(make('p','专题参考','notice'));
      const title = make('h3', r.title || r.originalTitle); card.append(title);
      if (r.originalTitle && r.originalTitle !== r.title) card.append(make('p',r.originalTitle,'notice'));
      card.append(make('p',[r.artist,r.date,r.period].filter(Boolean).join(' · '),'notice'));
      card.append(make('p',r.scripts.join(' / ') + ' · ' + (r.recordType || '资料待核实'),'notice'));
      const actions = make('div',undefined,'rightsActions');
      actions.append(button('参考此作', () => {
        chosen = r;
        by('callReference').textContent = '参考资料 · ' + (r.title || r.originalTitle) + ' · ' + r.artist;
        by('callReferenceLink').replaceChildren(sourceLink('查看出处',r.source));
        if (/^[\u3400-\u9fff\s]{1,40}$/u.test(r.title || '')) by('callText').value = r.title;
        if (r.scripts.some(s => categories[s])) { category = r.scripts.find(s => categories[s]); tabs(); render(); }
        renderFonts(); preview();
        by('callWorkbench').scrollIntoView({behavior:'smooth',block:'start'});
      }), sourceLink(r.id.startsWith('local-') ? '查看资料出处' : '查看馆藏字形与出处',r.source));
      card.append(actions);
      if (r.image && r.imageRights === 'Met Open Access · Public Domain') {
        const show = button('显示开放馆藏图', () => {
          const img = make('img'); img.alt = r.title || r.originalTitle; img.loading = 'lazy'; img.src = r.image;
          img.onerror = () => img.replaceWith(make('p','馆藏图暂不可用，请查看出处。','notice'));
          show.replaceWith(img,make('p',r.imageRights + ' · ' + r.credit,'notice'));
        });
        card.append(show);
      }
      root.append(card);
    }
    by('callMore').hidden = limit >= list.length;
  }
  function renderFonts() {
    const select = by('callFont'), previous = select.value;
    select.replaceChildren();
    const names = categories[category]?.[1] || ['Ma Shan Zheng','LXGW WenKai TC','Noto Serif SC'];
    for (const name of names) {
      const f = FontCatalog.fonts.find(x => x.name === name);
      if (f) { const o = make('option', name + ' · 风格参考'); o.value = name; select.append(o); }
    }
    if (Array.from(select.options).some(o => o.value === previous)) select.value = previous;
    by('callFontSource').replaceChildren();
    by('callExtraSources').replaceChildren();
    if (specialistSources[category]) {
      const [label,url] = specialistSources[category];
      by('callExtraSources').append('专项字体来源 · ',sourceLink(label,url),'。可导入有权使用的本地字体。');
    }
    updateFont();
  }
  async function updateFont() {
    const version = ++fontVersion, name = by('callFont').value;
    fontLoaded = false;
    activeFont = FontCatalog.fonts.find(f => f.name === name) || null;
    by('callLocalActive').checked = false;
    by('callEdit').disabled = !activeFont;
    by('callFontSource').replaceChildren();
    if (activeFont) {
      by('callFontSource').append(sourceLink('字体来源',activeFont.source), ' · ', sourceLink('许可说明',activeFont.licenseUrl));
      try {
        await loadFont(activeFont);
        await document.fonts.load('32px ' + JSON.stringify(name), by('callText').value);
        if (version === fontVersion) { fontLoaded = true; preview(); }
      } catch { if (version === fontVersion) status('在线字体加载失败，可重试或导入本地字体。'); }
    }
    preview();
  }
  function fontName() {
    return by('callLocalActive').checked && localFace ? localFace.family : activeFont?.name || 'serif';
  }
  function preview() {
    const text = by('callText').value || '山河旧梦', stage = by('callPreview');
    stage.textContent = text; stage.style.fontFamily = JSON.stringify(fontName()) + ', serif';
    stage.style.color = by('callColor').value;
    stage.style.writingMode = by('callDirection').value === 'vertical' ? 'vertical-rl' : 'horizontal-tb';
    const checked = activeFont && !by('callLocalActive').checked ? FontCatalog.checkCoverage(activeFont,text) : null;
    by('callPng').disabled = by('callLocalActive').checked ? !localFace : !fontLoaded || !checked?.known || !!checked?.missing.length;
    by('callCoverage').textContent = checked ? (checked.known ? (checked.missing.length ? '目录提示缺字 ' + checked.missing.join(' ') : '目录字符映射覆盖当前标题。') : '字符覆盖信息待核实。') : '本地字体请自行核对字形与授权。';
  }
  by('callFont').onchange = updateFont;
  for (const id of ['callText','callColor','callDirection','callLocalActive']) by(id).addEventListener('input',preview);
  by('callLocalFile').onchange = async () => {
    const file = by('callLocalFile').files[0]; if (!file) return;
    try {
      const face = new FontFace('GfiCalligraphyLocal' + Date.now(), await file.arrayBuffer());
      await face.load(); document.fonts.add(face);
      if (localFace) document.fonts.delete(localFace);
      localFace = face; by('callLocalActive').disabled = false; by('callLocalActive').checked = true;
      by('callEdit').disabled = true; status('本地字体已载入，仅用于当前页面。'); preview();
    } catch { status('无法读取字体，请选择有效的 TTF、OTF 或 WOFF 文件。'); }
    finally { by('callLocalFile').value = ''; }
  };
  by('callLocalActive').onchange = () => { by('callEdit').disabled = by('callLocalActive').checked || !activeFont; preview(); };
  by('callEdit').onclick = () => {
    if (!activeFont || by('callLocalActive').checked) return;
    openEditor(activeFont, {text:by('callText').value || '山河旧梦',color:by('callColor').value,
      direction:by('callDirection').value,size:80,x:50,y:50,transparent:true});
  };
  by('callPng').onclick = async () => {
    const text = by('callText').value || '山河旧梦';
    try {
      await document.fonts.load('80px ' + JSON.stringify(fontName()), text);
      const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 900;
      const ctx = canvas.getContext('2d'), vertical = by('callDirection').value === 'vertical';
      const chars = Array.from(text); let size = 140;
      ctx.font = size + 'px ' + JSON.stringify(fontName());
      const width = ctx.measureText(text).width;
      size = Math.floor(size * Math.min(1, 1400 / Math.max(width,1), 740 / Math.max(vertical ? size * chars.length : size,1)));
      ctx.font = size + 'px ' + JSON.stringify(fontName()); ctx.fillStyle = by('callColor').value;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (vertical) chars.forEach((ch,i) => ctx.fillText(ch,800,450 + (i - (chars.length-1)/2)*size));
      else ctx.fillText(text,800,450);
      const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
      if (!blob) throw Error();
      const url = URL.createObjectURL(blob), a = make('a'); a.href = url; a.download = 'calligraphy-title.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(url),1000);
    } catch { status('导出失败，请确认字体已加载。'); }
  };
  by('callSearch').oninput = () => { limit = 24; render(); };
  by('callOpenOnly').onchange = () => { limit = 24; render(); };
  by('callMore').onclick = () => { limit += 24; render(); };
  by('callImport').onchange = async () => {
    const file = by('callImport').files[0]; if (!file) return;
    try {
      if (file.size > 2*1024*1024) throw Error('文件超过 2 MB');
      const rows = JSON.parse(await file.text()); if (!Array.isArray(rows)) throw Error('请使用参考条目数组');
      const next = [...imported]; let count = 0;
      for (const row of rows.slice(0,1000)) {
        if (!row || typeof row.title !== 'string' || !Array.isArray(row.scripts) || !row.scripts.length ||
          !row.scripts.every(s => Object.hasOwn(categories,s))) throw Error('条目名称或书体不正确');
        const url = new URL(row.source); if (!['https:','http:'].includes(url.protocol)) throw Error('出处链接无效');
        if (all().some(r => r.source === url.href) || next.some(r => r.source === url.href)) continue;
        next.push({id:'local-'+Date.now()+'-'+count,title:row.title.slice(0,100),artist:String(row.artist||'未记录').slice(0,100),
          date:String(row.date||'年代未记录').slice(0,80),period:String(row.period||'').slice(0,80),
          scripts:row.scripts,source:url.href,recordType:'用户导入 · 待核实'});
        count++;
      }
      localStorage.setItem(importedKey,JSON.stringify(next)); imported = next; limit = 24; render(); status('已导入 ' + count + ' 条本机参考，出处需自行核实。');
    } catch (e) { status('导入失败，' + e.message); }
    finally { by('callImport').value = ''; }
  };
  by('callTemplate').onclick = () => {
    const data = [{title:'参考作品名称',artist:'作者或传称',date:'馆藏年代',period:'时代',scripts:['楷书'],source:'https://example.org/collection/item'}];
    const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})), a = make('a');
    a.href = url; a.download = 'calligraphy-reference-template.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
  };
  tabs(); render(); renderFonts(); preview();
})();
