(function () {
  const by = id => document.getElementById(id);
  let worker, currentImage, scores, running = false, request = 0;
  const scene = {
    get: img => img && img === currentImage ? scores : null
  };
  window.CreatorScene = scene;
  function status(message) { by('aiStatus').textContent = message; }
  function refresh() {
    by('aiAnalyze').disabled = !image || running;
    by('aiCancel').hidden = !running;
  }
  function cancel() {
    request++;
    if (worker) worker.terminate();
    worker = null; running = false; scores = null; refresh();
  }
  by('aiCancel').onclick = () => { cancel(); status('已取消 AI 识别，普通推荐仍可使用。'); };
  document.addEventListener('creator-image-changed', () => {
    if (image !== currentImage) {
      if (running) cancel();
      scores = null;
      status(image ? '可选择下载模型并识别画面。' : '请先选择图片或截取视频画面。');
    }
    refresh();
  });
  refresh();
  function finish() { running = false; refresh(); }
  function startWorker() {
    if (worker) return;
    worker = new Worker('scene-worker.js?v=1', {type:'module'});
    worker.onmessage = ({data}) => {
      if (data.type === 'progress') {
        status('正在下载模型文件 · ' + Math.round(data.loaded / data.total * 100) + '%');
      } else if (data.id === request && data.type === 'analyzing') {
        status('正在本机分析画面…');
      } else if (data.id === request && data.type === 'result') {
        if (currentImage === image && data.scores.length) {
          scores = data.scores;
          status('AI 画面建议 · ' + scores.slice(0, 3).map(s => s.mood).join(' / ') + '。可手动指定风格。');
          by('recommend').click();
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
    try {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 512 / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
      if (!blob) throw Error('无法读取画面');
      startWorker(); worker.postMessage({id, blob});
    } catch {
      status('无法准备画面，请尝试其他图片。'); finish();
    }
  };
})();
