// Transfer small areas of observed ink to matching stroke interiors and edges.
// The base character still supplies the structure of previously unseen glyphs.
(function(root) {
  const side = 240, tile = 15, cell = 5;
  function sample(image, x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const at = (a,b) => a < 0 || b < 0 || a >= image.width || b >= image.height ? 0 : image.alpha[b*image.width+a];
    return (at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy;
  }
  function descriptor(pixels, stride, x, y) {
    const vector = [];
    for(let row=0;row<3;row++) for(let col=0;col<3;col++){
      let sum=0;
      for(let j=0;j<cell;j++) for(let i=0;i<cell;i++) sum+=pixels[(y+row*cell+j)*stride+x+col*cell+i];
      vector.push(Math.min(1,sum/(cell*cell*170)));
    }
    return vector;
  }
  function profile(images) {
    const patches=[], aspects=[];
    for(const image of images){
      const box=image.box, scale=208/Math.max(box.width,box.height);
      aspects.push(box.width/box.height);
      const width=Math.max(tile,Math.ceil(box.width*scale)),height=Math.max(tile,Math.ceil(box.height*scale));
      const pixels=new Uint8Array(width*height);
      for(let y=0;y<height;y++) for(let x=0;x<width;x++)
        pixels[y*width+x]=sample(image,box.x+(x+.5)/scale-.5,box.y+(y+.5)/scale-.5);
      for(let y=0;y<=height-tile;y+=8) for(let x=0;x<=width-tile;x+=8)
        patches.push({pixels,width,x,y,feature:descriptor(pixels,width,x,y)});
    }
    const step=Math.max(1,Math.ceil(patches.length/1800));
    return {patches:patches.filter((_,i)=>i%step===0),aspect:aspects.sort((a,b)=>a-b)[Math.floor(aspects.length/2)]};
  }
  function transfer(mask, style) {
    const base={alpha:mask,width:96,height:96},guide=new Uint8Array(side*side);
    const sx=side/96*Math.min(1.13,Math.max(.7,style.aspect)), sy=side/96;
    for(let y=0;y<side;y++) for(let x=0;x<side;x++){
      const tx=(x+.5-side/2)/sx+47.5, ty=(y+.5)/sy-.5;
      guide[y*side+x]=sample(base,tx,ty);
    }
    const total=new Float32Array(side*side),weight=new Float32Array(side*side);
    for(let y=0;y<=side-tile;y+=5) for(let x=0;x<=side-tile;x+=5){
      const feature=descriptor(guide,side,x,y);
      if(!feature.some(v=>v>.02))continue;
      let winner, best=Infinity;
      // Rotate the first candidate to vary equivalent texture patches deterministically.
      const start=(x*89+y*137)%style.patches.length;
      for(let k=0;k<style.patches.length;k++){
        const p=style.patches[(k+start)%style.patches.length];
        let score=0;
        for(let n=0;n<9&&score<best;n++)score+=(feature[n]-p.feature[n])**2;
        if(score<best){best=score;winner=p;if(best<.000001)break;}
      }
      for(let j=0;j<tile;j++) for(let i=0;i<tile;i++){
        const t=(y+j)*side+x+i,w=(1+Math.min(i,tile-1-i))*(1+Math.min(j,tile-1-j));
        const ink=winner.pixels[(winner.y+j)*winner.width+winner.x+i];
        total[t]+=w*ink;weight[t]+=w;
      }
    }
    return Uint8Array.from(guide,(v,i)=>weight[i]?Math.round(.28*v+.72*total[i]/weight[i]):v);
  }
  const api={side,profile,transfer};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SampleSurface=api;
})(globalThis);
