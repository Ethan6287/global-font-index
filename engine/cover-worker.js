importScripts('../glyph-model.js', 'sample-surface.js');

self.onmessage = ({data}) => {
  try {
    const {samples, masks, text} = data, cell = SampleSurface.side;
    const known = new Map(samples.map(s => [s.char, s]));
    function centered(s, side, padding) {
      const {box} = s, result = new Uint8Array(side * side);
      const scale = (side - padding) / Math.max(box.width, box.height);
      for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
        const xx=Math.floor((x-side/2)/scale+box.x+box.width/2);
        const yy=Math.floor((y-side/2)/scale+box.y+box.height/2);
        if(xx>=0&&xx<s.width&&yy>=0&&yy<s.height)result[y*side+x]=s.alpha[yy*s.width+xx];
      }
      return result;
    }
    const fit = GlyphModel.fit(samples.map(s => [masks[s.char], centered(s, 96, 18)]));
    const style = SampleSurface.profile(samples);
    const generated = new Map();
    const outputs = Array.from(text, ch => {
      if (!generated.has(ch)) generated.set(ch, known.has(ch) ? centered(known.get(ch),cell,20) :
        SampleSurface.transfer(GlyphModel.predict(masks[ch],fit),style));
      return generated.get(ch);
    });
    self.postMessage({cell,outputs}, [...new Set(outputs.map(p=>p.buffer))]);
  } catch (error) { self.postMessage({error:error.message}); }
};
