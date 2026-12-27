(function (root) {
  const side = 96, area = side * side, center = (side - 1) / 2;
  const identity = {width:1, height:1, shear:0, strokeX:0, strokeY:0};
  const offsets = [[-3,0],[-1,0],[1,0],[3,0],[0,-3],[0,-1],[0,1],[0,3],[-2,-2],[-2,2],[2,-2],[2,2]];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const inside = (x, y) => x >= 0 && y >= 0 && x < side && y < side;
  function pixel(mask,x,y) { return inside(x,y) ? mask[y*side+x] : 0; }
  function stroke(mask,amount,horizontal) {
    if (!amount) return mask;
    const result = new Uint8Array(area), radius = Math.abs(amount);
    for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
      let value=amount>0?0:255;
      for (let d=-radius;d<=radius;d++) {
        const sample=pixel(mask,x+(horizontal?d:0),y+(horizontal?0:d));
        value=amount>0?Math.max(value,sample):Math.min(value,sample);
      }
      result[y*side+x]=value;
    }
    return result;
  }
  function reshape(mask, model) {
    const warped=new Uint8Array(area);
    for (let y=0;y<side;y++) {
      const sy=(y-center)/model.height+center, top=Math.floor(sy), fy=sy-top;
      for (let x=0;x<side;x++) {
        const sx=(x-center-model.shear*(sy-center))/model.width+center, left=Math.floor(sx), fx=sx-left;
        const upper=pixel(mask,left,top)*(1-fx)+pixel(mask,left+1,top)*fx;
        const lower=pixel(mask,left,top+1)*(1-fx)+pixel(mask,left+1,top+1)*fx;
        warped[y*side+x]=Math.round(upper*(1-fy)+lower*fy);
      }
    }
    return stroke(stroke(warped,model.strokeX,true),model.strokeY,false);
  }
  function overlap(a,b) {
    let common=0,total=0;
    for(let i=0;i<area;i++){common+=Math.min(a[i],b[i]);total+=Math.max(a[i],b[i]);}
    return total?common/total:0;
  }
  function topology(mask) {
    const seen=new Uint8Array(area), queue=new Int32Array(area);
    let inkRegions=0,enclosures=0;
    for(let start=0;start<area;start++){
      if(seen[start])continue;
      const ink=mask[start]>=128;
      let head=0,tail=1,border=false;
      queue[0]=start;seen[start]=1;
      while(head<tail){
        const p=queue[head++],x=p%side,y=(p/side)|0;
        if(x===0||y===0||x===side-1||y===side-1)border=true;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          if((dx===0&&dy===0)||(!ink&&dx!==0&&dy!==0)||!inside(x+dx,y+dy))continue;
          const q=(y+dy)*side+x+dx;
          if(!seen[q]&&(mask[q]>=128)===ink){seen[q]=1;queue[tail++]=q;}
        }
      }
      if(tail>=4){if(ink)inkRegions++;else if(!border)enclosures++;}
    }
    return inkRegions+':'+enclosures;
  }
  function guarded(mask,model) {
    const expected=topology(mask);
    for(const amount of [1,.75,.5,.25]){
      const adjusted={
        width:1+(model.width-1)*amount,height:1+(model.height-1)*amount,shear:model.shear*amount,
        strokeX:Math.trunc(model.strokeX*amount+Math.sign(model.strokeX)*.5),
        strokeY:Math.trunc(model.strokeY*amount+Math.sign(model.strokeY)*.5),
      };
      const result=reshape(mask,adjusted);
      if(topology(result)===expected)return result;
    }
    return mask;
  }
  function fitShape(pairs) {
    if(!pairs.length)throw new Error('请选择至少一个可读的参考字。');
    const cache=new Map();
    function grade(shape){
      const key=JSON.stringify(shape);
      if(!cache.has(key)){
        const mean=pairs.reduce((sum,[base,ref])=>sum+overlap(reshape(base,shape),ref),0)/pairs.length;
        cache.set(key,mean-.002*(Math.abs(shape.width-1)+Math.abs(shape.height-1)+Math.abs(shape.shear)+
          .025*(Math.abs(shape.strokeX)+Math.abs(shape.strokeY))));
      }
      return cache.get(key);
    }
    let best=identity;
    for(let x=-2;x<=3;x++)for(let y=-2;y<=3;y++){
      const candidate={...identity,strokeX:x,strokeY:y};
      if(grade(candidate)>grade(best))best=candidate;
    }
    const search={
      width:[.84,.92,.96,1,1.04,1.08,1.16],height:[.84,.92,.96,1,1.04,1.08,1.16],
      shear:[-.15,-.08,-.03,0,.03,.08,.15],strokeX:[-2,-1,0,1,2,3],strokeY:[-2,-1,0,1,2,3],
    };
    for(let step=0;step<2;step++)for(const [field,values] of Object.entries(search)){
      const initial=best;
      for(const value of values){
        const candidate={...initial,[field]:value};
        if(grade(candidate)>grade(best))best=candidate;
      }
    }
    return best;
  }
  const nearby=[];
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
    const distance=Math.hypot(dx,dy);
    if(distance>0&&distance<=4)nearby.push({dx,dy,distance});
  }
  function contourDistance(mask){
    const result=new Float32Array(area);
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      const i=y*side+x,value=mask[i];
      if(value>0&&value<255){result[i]=value/255-.5;continue;}
      const ink=value>=128;
      let nearest=4.5;
      for(const {dx,dy,distance} of nearby){
        if(distance<nearest&&(pixel(mask,x+dx,y+dy)>=128)!==ink)nearest=distance;
      }
      result[i]=(nearest-.5)*(ink?1:-1);
    }
    return result;
  }
  function features(distance,x,y){
    const values=offsets.map(([dx,dy])=>inside(x+dx,y+dy)?distance[(y+dy)*side+x+dx]/4:-1);
    return [1,...values,...values.map(value=>value*value)];
  }
  function solve(matrix,labels){
    for(let i=0;i<labels.length;i++){
      const divider=matrix[i][i];
      for(let j=i;j<labels.length;j++)matrix[i][j]/=divider;
      labels[i]/=divider;
      for(let k=0;k<labels.length;k++)if(k!==i){
        const factor=matrix[k][i];
        for(let j=i;j<labels.length;j++)matrix[k][j]-=factor*matrix[i][j];
        labels[k]-=factor*labels[i];
      }
    }
    return labels;
  }
  function fitLocal(pairs,shape){
    const n=1+offsets.length*2,matrix=Array.from({length:n},()=>new Float64Array(n));
    const rhs=new Float64Array(n);
    let count=0;
    for(const [base,target] of pairs){
      const distance=contourDistance(guarded(base,shape)),reference=contourDistance(target);
      for(let y=0;y<side;y++)for(let x=0;x<side;x++){
        const i=y*side+x;
        if(Math.abs(distance[i])>=2.25)continue;
        const vector=features(distance,x,y),targetShift=clamp(reference[i]-distance[i],-1.5,1.5);
        count++;
        for(let j=0;j<n;j++){
          rhs[j]+=vector[j]*targetShift;
          for(let k=j;k<n;k++)matrix[j][k]+=vector[j]*vector[k];
        }
      }
    }
    for(let j=0;j<n;j++){
      matrix[j][j]+=.02*Math.max(1,count);
      for(let k=j+1;k<n;k++)matrix[k][j]=matrix[j][k];
    }
    return solve(matrix,rhs);
  }
  function applyLocal(base,coefficients){
    const structure=topology(base),distance=contourDistance(base),shift=new Float32Array(area);
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      const i=y*side+x;
      if(Math.abs(distance[i])<2.25){
        const vector=features(distance,x,y);
        shift[i]=clamp(vector.reduce((sum,v,j)=>sum+v*coefficients[j],0),-1.5,1.5);
      }
    }
    for(const strength of [1,.5,.25]){
      const result=base.slice();
      for(let i=0;i<area;i++)if(shift[i])result[i]=Math.round(clamp(distance[i]+.5+strength*shift[i],0,1)*255);
      if(topology(result)===structure)return result;
    }
    return base;
  }
  function fit(pairs){
    const shape=fitShape(pairs);
    if(pairs.length<2)return {shape,coefficients:null};
    const validation=[0,pairs.length-1].map(index=>{
      const train=pairs.filter((_,i)=>i!==index),held=pairs[index],trial=fitShape(train);
      const base=guarded(held[0],trial);
      return overlap(applyLocal(base,fitLocal(train,trial)),held[1])-overlap(base,held[1]);
    });
    const accepted=Math.min(...validation)>=-.02&&(validation[0]+validation[1])/2>=.005;
    return {shape,coefficients:accepted?fitLocal(pairs,shape):null};
  }
  function predict(mask,model){
    const base=guarded(mask,model.shape);
    return model.coefficients?applyLocal(base,model.coefficients):base;
  }
  const api={side,fit,predict,overlap,reshape,topology};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.GlyphModel=api;
})(globalThis);
