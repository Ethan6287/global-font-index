(function () {
  const by = id => document.getElementById(id);
  let worker, currentImage, scores, running = false, request = 0, timer;
  const scene = {
    get: img => img && img === currentImage ? scores : null
  };
  window.CreatorScene = scene;
  try { by('autoAi').checked = localStorage.getItem('gfi-auto-scene-v1') !== 'off'; } catch {}
  function status(message) { by('aiStatus').textContent = message; }
  function refresh() {
    by('aiAnalyze').disabled = !image || running;
    by('aiCancel').hidden = !running;
  }
  function cancel() {
    request++;
    if (worker) worker.terminate();
    worker = null; scores = null; finish();
  }
  by('aiCancel').onclick = () => { cancel(); status('已取消 AI 识别，普通推荐仍可使用。'); };
  document.addEventListener('creator-image-changed', ({detail}) => {
    if (image !== currentImage) {
      if (running) cancel();
      scores = null;
      status(image ? '已有画面，可以运行识别。' : '导入素材后开始。');
    }
    refresh();
    if (image && detail?.automatic && by('autoAi').checked) by('aiAnalyze').click();
  });
  refresh();
  status('导入素材后开始。');
  function finish() { clearTimeout(timer); running = false; refresh(); }
  by('autoAi').onchange = () => {
    try { localStorage.setItem('gfi-auto-scene-v1', by('autoAi').checked ? 'on' : 'off'); } catch {}
    if (by('autoAi').checked && image && !scene.get(image)) by('aiAnalyze').click();
    else if (!by('autoAi').checked && running) {
      cancel();
      status('自动识别已关闭，当前画面建议仍可使用。');
    }
  };
  function startWorker() {
    if (worker) return;
    worker = new Worker('scene-worker.js?v=1', {type:'module'});
    worker.onmessage = ({data}) => {
      if (data.type === 'progress') {
        if(running)status('正在下载模型文件 · 当前文件 ' + Math.round(data.loaded / data.total * 100) + '%');
      } else if (data.id === request && data.type === 'analyzing') {
        status('正在本机分析画面…');
      } else if (data.id === request && data.type === 'result') {
        if (currentImage === image && data.scores.length) {
          scores = data.scores;
          const clearSignal = scores.length >= 2 && scores[0].score-scores[1].score>=.045;
          status(clearSignal ? 'AI 画面建议 · ' + scores.slice(0, 3).map(s => s.mood).join(' / ') :
            'AI 未检出明显风格，方案采用画面亮度、色彩和留白。可手选风格。');
          if(!by('dismissRecommend').hidden)by('recommend').click();
        } else status('画面已更换，请重新识别。');
        finish();
      } else if (data.id === request && data.type === 'error') {
        status('模型加载或分析失败。可重试，或继续使用普通推荐。');
        finish();
      }
    };
    worker.onerror = () => {
      worker.terminate(); worker = null;
      status('当前浏览器无法运行模型。普通推荐仍可使用。'); finish();
    };
  }
  by('aiAnalyze').onclick = async () => {
    if (!image || running) return;
    const img = image, id = ++request;
    currentImage = img; scores = null; running = true; refresh();
    status('正在准备画面和模型…');
    timer = setTimeout(() => {
      if(id!==request)return;
      cancel();
      status('AI 识别等待超时。可重试，现有画面方案可继续编辑。');
    },90000);
    try {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 512 / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
      if(id!==request||img!==image)return;
      if (!blob) throw Error('无法读取画面');
      startWorker(); worker.postMessage({id, blob});
    } catch {
      if(id===request){status('无法准备画面，请尝试其他图片。'); finish()}
    }
  };
})();
