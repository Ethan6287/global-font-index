(function () {
  const by = id => document.getElementById(id);
  const keys = ['font-favorites', 'gfi-creator-preferences-v1', 'gfi-creator-styles-v1', 'gfi-screen-research-v1', 'gfi-calligraphy-references-v1', 'gfi-screen-poster-matches-v1'];
  const status = message => { by('transferStatus').textContent = message; };
  const dataURL = blob => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob);
  });
  function decodeImage(value) {
    if (!value) return null;
    const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(value);
    if (!match) throw Error('项目背景格式不受支持');
    const bytes = Uint8Array.from(atob(match[2]), c => c.charCodeAt(0));
    return new Blob([bytes], {type:match[1]});
  }
  function download(value) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(value)], {type:'application/json'}));
    const a = document.createElement('a'); a.href = url; a.download = 'global-font-index-workspace.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  by('transferOpen').onclick = () => { status('备份包含本机项目背景和研究笔记，请妥善保管。'); by('transferDialog').showModal(); };
  by('transferClose').onclick = () => by('transferDialog').close();
  by('transferExport').onclick = async () => {
    by('transferExport').disabled = true;
    try {
      status('正在整理工作区…');
      const storage = {};
      for (const key of keys) { const v = localStorage.getItem(key); if (v !== null) storage[key] = JSON.parse(v); }
      const projects = await CreatorProjects.list();
      const packed = [];
      for (const p of projects) packed.push({...p, background:p.background ? await dataURL(p.background) : null});
      const pack = {format:'global-font-index-workspace', version:1, exportedAt:new Date().toISOString(), storage, projects:packed};
      if (new Blob([JSON.stringify(pack)]).size > 50 * 1024 * 1024) throw Error('备份超过 50 MB，请减少项目背景后重试');
      download(pack); status('备份已生成，可在另一台设备导入。');
    } catch (e) { status('导出失败，' + e.message + '。'); }
    finally { by('transferExport').disabled = false; }
  };
  by('transferImport').onchange = async () => {
    const file = by('transferImport').files[0]; if (!file) return;
    try {
      if (file.size > 50 * 1024 * 1024) throw Error('备份超过 50 MB');
      const pack = JSON.parse(await file.text());
      if (pack.format !== 'global-font-index-workspace' || pack.version !== 1 || !pack.storage || !Array.isArray(pack.projects)) throw Error('备份格式不正确');
      const entries = keys.filter(k => Object.hasOwn(pack.storage, k)).map(k => [k, pack.storage[k]]);
      for (const [key, value] of entries) {
        if (!value || typeof value !== 'object' || ((key === keys[0] || key === keys[2] || key === keys[4]) && !Array.isArray(value))) throw Error('工作区资料格式不正确');
      }
      const projects = pack.projects.map(p => {
        if (!p || typeof p.name !== 'string' || !p.settings || !fonts.some(f => f.name === p.settings.fontName)) throw Error('项目字体或格式不匹配');
        return {name:p.name.slice(0, 60), settings:p.settings, background:decodeImage(p.background)};
      });
      if (!confirm('导入将替换当前收藏、偏好、样式、研究笔记和碑帖参考中备份包含的资料，并新增项目草稿。继续？')) return;
      status('正在导入…');
      await CreatorProjects.append(projects);
      for (const [key, value] of entries) localStorage.setItem(key, JSON.stringify(value));
      status('导入完成，正在刷新工作区。'); location.reload();
    } catch (e) { status('导入未完成，' + e.message + '。如已新增项目，请在项目草稿中检查。'); }
    finally { by('transferImport').value = ''; }
  };
})();

