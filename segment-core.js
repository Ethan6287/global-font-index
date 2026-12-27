(function (root) {
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function colorDistance(a,b) {
    const r=(a[0]-b[0])/255,g=(a[1]-b[1])/255,bl=(a[2]-b[2])/255;
    return .3*r*r+.59*g*g+.11*bl*bl;
  }
  function palette(data, indices) {
    const bins=new Map();
    for(let j=0;j<indices.length;j++){
      const i=indices[j]*4,r=data[i],g=data[i+1],b=data[i+2],key=(r>>4)*256+(g>>4)*16+(b>>4);
      let v=bins.get(key);if(!v){v=[0,0,0,0];bins.set(key,v)}
      v[0]+=r;v[1]+=g;v[2]+=b;v[3]++;
    }
    return [...bins.values()].sort((a,b)=>b[3]-a[3]).slice(0,24)
      .map(v=>[v[0]/v[3],v[1]/v[3],v[2]/v[3]]);
  }
  function segment({data,width:w,height:h,seeds,tolerance=22,smooth=45}) {
    const n=w*h, source=n, sink=n+1, size=n+2, fg=[],bg=[],border=[];
    if(data.length!==n*4||seeds.length!==n)throw Error('图像数据无效');
    for(let p=0;p<n;p++) {
      if(seeds[p]===1)fg.push(p);
      if(seeds[p]===2)bg.push(p);
      if(seeds[p]===3)border.push(p);
    }
    if(!fg.length||(!bg.length&&!border.length))throw Error('请标记前景和背景。');
    const explicitBackground=palette(data,bg),foregroundSamples=palette(data,fg);
    // A brush crossing a thin stroke may sample the background on either side.
    const cleanForeground=foregroundSamples.filter(color=>explicitBackground.every(background=>colorDistance(color,background)>.008));
    const fp=cleanForeground.length?cleanForeground:foregroundSamples;
    // A cropped title can touch the frame. Exclude similar colors
    // from the automatic background samples and keep the border editable.
    const edgePalette=palette(data,border).filter(color=>fp.every(ink=>colorDistance(color,ink)>.018));
    const bp=[...explicitBackground,...edgePalette];
    if(!bp.length)throw Error('请用背景笔刷标出一处背景。');
    const maxEdges=2*(2*n+(w-1)*h+w*(h-1))+16;
    const head=new Int32Array(size);head.fill(-1);
    const to=new Int32Array(maxEdges),next=new Int32Array(maxEdges),cap=new Float32Array(maxEdges);
    let edge=0;
    function pair(a,b,ab,ba) {
      to[edge]=b;cap[edge]=ab;next[edge]=head[a];head[a]=edge++;
      to[edge]=a;cap[edge]=ba;next[edge]=head[b];head[b]=edge++;
    }
    function dist(p,pal){
      const i=p*4;let best=1;
      for(let k=0;k<pal.length;k++){
        const c=pal[k],r=(data[i]-c[0])/255,g=(data[i+1]-c[1])/255,b=(data[i+2]-c[2])/255;
        best=Math.min(best,.3*r*r+.59*g*g+.11*b*b);
      }
      return best;
    }
    const tol=Math.max(.025,tolerance/100),lambda=Math.max(.05,smooth/45)*1.4;
    function contrast(p,q) {
      const i=p*4,j=q*4,r=(data[i]-data[j])/255,g=(data[i+1]-data[j+1])/255,b=(data[i+2]-data[j+2])/255;
      const d=.3*r*r+.59*g*g+.11*b*b;
      return lambda*(.015+Math.exp(-d/(2*.085*.085)));
    }
    for(let p=0;p<n;p++){
      let a,b;
      if(seeds[p]===1){a=1000;b=0}
      else if(seeds[p]===2){a=0;b=1000}
      else{
        const df=dist(p,fp),db=dist(p,bp),scale=tol*tol;
        a=Math.min(12,db/scale);b=Math.min(12,df/scale);
        if(df>4*scale){a=0;b=12}
      }
      pair(source,p,a,0);pair(p,sink,b,0);
      const x=p%w,y=(p/w)|0;
      if(x) {const q=p-1,c=contrast(p,q);pair(p,q,c,c)}
      if(y) {const q=p-w,c=contrast(p,q);pair(p,q,c,c)}
    }
    // Dinic blocking flow, using an explicit path stack to avoid recursion.
    const level=new Int32Array(size),cur=new Int32Array(size),bfs=new Int32Array(size);
    const path=new Int32Array(size),nodes=new Int32Array(size);
    const eps=1e-5;
    function levels(){
      level.fill(-1);level[source]=0;let l=0,r=0;bfs[r++]=source;
      while(l<r){
        const u=bfs[l++];
        for(let e=head[u];e!==-1;e=next[e]){
          const v=to[e];if(cap[e]>eps&&level[v]===-1){level[v]=level[u]+1;bfs[r++]=v}
        }
      }
      return level[sink]!==-1;
    }
    while(levels()){
      cur.set(head);let depth=0;nodes[0]=source;
      while(depth>=0){
        const u=nodes[depth];
        if(u===sink){
          let amount=Infinity,first=-1;
          for(let k=0;k<depth;k++)amount=Math.min(amount,cap[path[k]]);
          for(let k=0;k<depth;k++){
            const e=path[k];cap[e]-=amount;cap[e^1]+=amount;
            if(first<0&&cap[e]<=eps)first=k;
          }
          if(first<0)break;
          depth=first;cur[nodes[depth]]=next[path[depth]];continue;
        }
        let e=cur[u];
        while(e!==-1&&(cap[e]<=eps||level[to[e]]!==level[u]+1))e=next[e];
        cur[u]=e;
        if(e===-1){
          level[u]=-1;depth--;
          if(depth>=0)cur[nodes[depth]]=next[path[depth]];
        }else{
          path[depth]=e;nodes[++depth]=to[e];
        }
      }
    }
    const seen=new Uint8Array(size),mask=new Uint8Array(n);
    let l=0,r=0;bfs[r++]=source;seen[source]=1;
    while(l<r){
      const u=bfs[l++];
      for(let e=head[u];e!==-1;e=next[e]){
        const v=to[e];if(cap[e]>1e-5&&!seen[v]){seen[v]=1;bfs[r++]=v}
      }
    }
    for(let p=0;p<n;p++)mask[p]=seen[p]?255:0;
    return mask;
  }
  const api={segment,colorDistance,clamp};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.LetteringSegment=api;
})(typeof self!=='undefined'?self:globalThis);
