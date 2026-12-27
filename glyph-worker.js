importScripts('glyph-model.js?v=1');
self.onmessage=({data})=>{
  try{
    const model=GlyphModel.fit(data.references);
    const outputs=data.characters.map(base=>GlyphModel.predict(base,model));
    self.postMessage({outputs,method:model.coefficients?'local':'shape'},outputs.map(mask=>mask.buffer));
  }catch(error){self.postMessage({error:error.message});}
};
