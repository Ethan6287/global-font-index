importScripts('segment-core.js?v=3');
self.onmessage=e=>{
  try{
    const mask=LetteringSegment.segment(e.data);
    self.postMessage({mask},[mask.buffer]);
  }catch(error){self.postMessage({error:error.message})}
};
