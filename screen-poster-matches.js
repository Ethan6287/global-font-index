(function () {
  const by = id => document.getElementById(id);
  const key = 'gfi-screen-poster-matches-v1';
  let records = {}, linked = null;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) records = saved;
  } catch {}
  const normalize = s => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  function announce() { document.dispatchEvent(new Event('screen-poster-match-updated')); }
  function persist(next) {
    try { localStorage.setItem(key, JSON.stringify(next)); records = next; announce(); return true; }
    catch { by('posterStatus').textContent = '本机存储失败，方案未保存。'; return false; }
  }
  function info() {
    by('posterLinked').textContent = linked ? '关联作品 · ' + linked.title + '。请框选对应版本的海报剧名。' : '当前为独立海报匹配。';
    by('posterUnlink').hidden = !linked;
    document.dispatchEvent(new Event('screen-poster-link-changed'));
  }
  const api = {
    current() { return linked; },
    open(work) {
      linked = work; by('posterTitle').value = work.title.slice(0, 40);
      by('posterOutput').value = work.title; by('posterVersion').value = ''; by('posterSource').value = '';
      by('posterTitle').dispatchEvent(new Event('input'));
      by('posterPanel').open = true; info();
      by('posterPanel').scrollIntoView({behavior:'smooth',block:'start'});
    },
    get(id) { return records[id] || null; },
    remove(id) {
      if (!records[id] || !confirm('清除这部作品保存在本机的海报匹配方案？')) return;
      const next = {...records}; delete next[id]; persist(next);
    },
    canSave(text) {
      return !!linked && [linked.title, linked.alternate].filter(Boolean).some(t => normalize(t) === normalize(text));
    },
    save(result, text, analysis, direction) {
      if (!api.canSave(text)) { by('posterStatus').textContent = '框内文字需与关联作品名称或英文别名一致。'; return false; }
      const source = by('posterSource').value.trim();
      if (source) {
        try { const url = new URL(source); if (!['https:','http:'].includes(url.protocol)) throw Error(); }
        catch { by('posterStatus').textContent = '请填写有效的海报来源链接。'; return false; }
      }
      const entry = {font:result.f.name,weight:result.weight,tracking:result.tracking,direction,
        color:analysis.color,background:analysis.background,score:result.score,posterTitle:text,
        version:by('posterVersion').value.trim().slice(0,80),source,updatedAt:new Date().toISOString()};
      if (records[linked.id] && !confirm('用当前方案替换这部作品已保存的本机海报方案？')) return false;
      if (!persist({...records,[linked.id]:entry})) return false;
      by('posterStatus').textContent = '已保存至该作品的本机方案。返回影视剧名库即可查看。';
      return true;
    }
  };
  window.ScreenPosterMatches = api;
  by('posterUnlink').onclick = () => { linked = null; info(); };
  info();
})();
