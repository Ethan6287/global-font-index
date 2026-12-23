// Load the optional model only after the creator requests scene analysis.
const scenes = [
  ['悬疑', 'a mysterious suspenseful dark thriller scene'],
  ['浪漫', 'a romantic intimate emotional scene'],
  ['文艺', 'a quiet poetic artistic cinematic scene'],
  ['现代', 'a contemporary urban everyday scene'],
  ['科幻', 'a futuristic science fiction scene'],
  ['历史', 'an ancient historical period costume scene'],
  ['武侠', 'a traditional Chinese wuxia martial arts period scene'],
  ['动作', 'a dynamic action adventure scene']
];
let classifierPromise;
async function classifier() {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      const { pipeline, env } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
      env.allowLocalModels = false;
      return pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', {
        dtype: 'q8',
        progress_callback: p => {
          if (p.status === 'progress' && p.total) self.postMessage({type:'progress', loaded:p.loaded, total:p.total});
        }
      });
    })().catch(error => { classifierPromise = null; throw error; });
  }
  return classifierPromise;
}
self.onmessage = async ({data}) => {
  const {id, blob} = data;
  let url;
  try {
    const model = await classifier();
    self.postMessage({type:'analyzing', id});
    url = URL.createObjectURL(blob);
    const scores = await model(url, scenes.map(s => s[1]));
    self.postMessage({type:'result', id, scores:scores.map(s => ({mood:scenes.find(x => x[1] === s.label)?.[0], score:s.score})).filter(s => s.mood)});
  } catch (error) {
    self.postMessage({type:'error', id, message:String(error?.message || error)});
  } finally { if (url) URL.revokeObjectURL(url); }
};
