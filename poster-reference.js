(function(){
 const by=id=>document.getElementById(id),canvas=by('posterCanvas'),ctx=canvas.getContext('2d');
 const crop=by('posterCrop'),cropCtx=crop.getContext('2d');
 let localFont=null;
 let image=null,url='',box={x:.12,y:.32,w:.76,h:.36},drag=null,revision=0;
 document.querySelector('a[href="#posterPanel"]').addEventListener('click',()=>{by('posterPanel').open=true});
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 function invalidate(){
  revision++;by('posterResults').replaceChildren();by('posterAnalysis').textContent='';
  by('posterMatch').disabled=!image;
 }
 function drawSelection(sync=true){
  if(!image)return;
  const w=canvas.width,h=canvas.height,x=box.x*w,y=box.y*h,bw=box.w*w,bh=box.h*h;
  ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);
  ctx.fillStyle='rgba(0,0,0,.45)';
  ctx.fillRect(0,0,w,y);ctx.fillRect(0,y,x,bh);ctx.fillRect(x+bw,y,w-x-bw,bh);ctx.fillRect(0,y+bh,w,h-y-bh);
  ctx.strokeStyle='#f0c783';ctx.lineWidth=Math.max(2,w/450);ctx.strokeRect(x,y,bw,bh);
  const sw=image.naturalWidth*box.w,sh=image.naturalHeight*box.h,s=Math.min(1,600/Math.max(sw,sh));
  crop.width=Math.max(1,Math.round(sw*s));crop.height=Math.max(1,Math.round(sh*s));
  cropCtx.drawImage(image,image.naturalWidth*box.x,image.naturalHeight*box.y,sw,sh,0,0,crop.width,crop.height);
  if(!drag)document.dispatchEvent(new CustomEvent('poster-crop-changed',{detail:{image,box:{...box}}}));
  if(sync)for(const k of ['x','y','w','h'])by('poster'+k.toUpperCase()).value=String(Math.round(box[k]*100));
 }
 function point(e){
  const r=canvas.getBoundingClientRect();
  return {x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)};
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!image)return;drag=point(e);canvas.setPointerCapture(e.pointerId);invalidate();
 });
 canvas.addEventListener('pointermove',e=>{
  if(!drag)return;const p=point(e);
  box={x:Math.min(drag.x,p.x),y:Math.min(drag.y,p.y),w:Math.max(.01,Math.abs(p.x-drag.x)),h:Math.max(.01,Math.abs(p.y-drag.y))};
  box.x=Math.min(box.x,1-box.w);box.y=Math.min(box.y,1-box.h);drawSelection();
 });
 const endDrag=()=>{
  if(!drag)return;
  drag=null;
  if(image)document.dispatchEvent(new CustomEvent('poster-crop-changed',{detail:{image,box:{...box}}}));
 };
 canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
 for(const k of ['x','y','w','h'])by('poster'+k.toUpperCase()).onchange=()=>{
  if(!image)return;
  for(const key of ['x','y','w','h'])box[key]=Number(by('poster'+key.toUpperCase()).value)/100;
  box.w=clamp(box.w||.01,.01,1);box.h=clamp(box.h||.01,.01,1);
  box.x=clamp(box.x||0,0,1-box.w);box.y=clamp(box.y||0,0,1-box.h);
  invalidate();drawSelection();
 };
 by('posterFile').onchange=()=>{
  const file=by('posterFile').files[0];if(!file)return;
  document.dispatchEvent(new Event('poster-crop-cleared'));
  invalidate();image=null;by('posterMatch').disabled=true;by('posterWorkspace').hidden=true;
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);
  const current=url,im=new Image();
  im.onload=()=>{
   if(current!==url)return;
   image=im;const scale=Math.min(1,1100/Math.max(im.naturalWidth,im.naturalHeight));
   canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));
   box={x:.12,y:.32,w:.76,h:.36};by('posterWorkspace').hidden=false;drawSelection();
   by('posterMatch').disabled=false;by('posterStatus').textContent='请框选剧名，并输入框内文字。';
  };
  im.onerror=()=>{if(current===url)by('posterStatus').textContent='无法读取图片，请选择其他图片。'};im.src=current;
 };
 by('posterClear').onclick=()=>{
  document.dispatchEvent(new Event('poster-crop-cleared'));
  revision++;image=null;drag=null;if(url)URL.revokeObjectURL(url);url='';
  by('posterFile').value='';by('posterWorkspace').hidden=true;by('posterMatch').disabled=true;
  by('posterResults').replaceChildren();by('posterAnalysis').textContent='';by('posterStatus').textContent='请选择本地海报。';
 };
 ['posterTitle','posterDirection','posterTone','posterRange'].forEach(id=>by(id).addEventListener('input',()=>{invalidate();if(image)by('posterStatus').textContent='设置已更新，可以重新匹配。'}));
 function median(a){a.sort((x,y)=>x-y);return a[Math.floor(a.length/2)]||0}
 function hex(rgb){return '#'+rgb.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('')}
 function luminance(r,g,b){return .2126*r+.7152*g+.0722*b}
 function describe(mask,w,h){
  let minX=w,minY=h,maxX=-1,maxY=-1,count=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]){
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);count++;
  }
  if(!count)return null;
  const bw=maxX-minX+1,bh=maxY-minY+1,N=48,ink=new Float32Array(N*N),area=new Float32Array(N*N);
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const i=Math.min(N-1,Math.floor((y-minY)*N/bh))*N+Math.min(N-1,Math.floor((x-minX)*N/bw));
   area[i]++;if(mask[y*w+x])ink[i]++;
  }
  for(let i=0;i<ink.length;i++)if(area[i])ink[i]/=area[i];
  return {ink,ratio:bw/bh,density:count/(bw*bh),bounds:[minX,minY,maxX,maxY]};
 }
 function analyzePixels(tone){
  const sw=image.naturalWidth*box.w,sh=image.naturalHeight*box.h,s=Math.min(1,320/Math.max(sw,sh));
  const w=Math.max(2,Math.round(sw*s)),h=Math.max(2,Math.round(sh*s)),c=document.createElement('canvas');
  c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,image.naturalWidth*box.x,image.naturalHeight*box.y,sw,sh,0,0,w,h);
  const data=g.getImageData(0,0,w,h).data,border=[[],[],[]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<2||y<2||x>=w-2||y>=h-2){
   const i=(y*w+x)*4;for(let k=0;k<3;k++)border[k].push(data[i+k]);
  }
  const bg=border.map(median),bgLum=luminance(...bg),hist=new Uint32Array(256),values=new Uint8Array(w*h);
  for(let p=0;p<w*h;p++){
   const i=p*4,r=data[i],g=data[i+1],b=data[i+2],lum=luminance(r,g,b);
   const d=tone==='light'?Math.max(0,lum-bgLum):tone==='dark'?Math.max(0,bgLum-lum):Math.sqrt(((r-bg[0])**2+(g-bg[1])**2+(b-bg[2])**2)/3);
   values[p]=clamp(Math.round(d),0,255);hist[values[p]]++;
  }
  let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];
  let left=0,leftSum=0,best=-1,threshold=24,total=w*h;
  for(let t=0;t<255;t++){
   left+=hist[t];leftSum+=t*hist[t];if(!left||left===total)continue;
   const diff=leftSum/left-(sum-leftSum)/(total-left),score=left*(total-left)*diff*diff;
   if(score>best){best=score;threshold=t}
  }
  threshold=Math.max(20,threshold);
  const raw=new Uint8Array(w*h),mask=new Uint8Array(w*h);
  for(let p=0;p<raw.length;p++)raw[p]=values[p]>threshold?1:0;
  let count=0;const colors=[[],[],[]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const p=y*w+x;if(!raw[p])continue;
   let neighbors=0;for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(w-1,x+1);xx++)neighbors+=raw[yy*w+xx];
   if(neighbors<3)continue;
   mask[p]=1;count++;const i=p*4;if((count&3)===0)for(let k=0;k<3;k++)colors[k].push(data[i+k]);
  }
  const desc=describe(mask,w,h);if(!desc||count<8)throw Error('框内可辨识笔画太少，请重新框选。');
  const dist=new Uint16Array(w*h);
  for(let p=0;p<dist.length;p++)dist[p]=mask[p]?500:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(!dist[p])continue;dist[p]=Math.min(dist[p],x?dist[p-1]+1:1,y?dist[p-w]+1:1)}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const p=y*w+x;if(!dist[p])continue;dist[p]=Math.min(dist[p],x<w-1?dist[p+1]+1:1,y<h-1?dist[p+w]+1:1)}
  let sumDist=0;for(const d of dist)sumDist+=d;
  return {desc,stroke:2*sumDist/count,color:hex(colors.map(median)),background:hex(bg),fraction:count/(w*h)};
 }
 function family(f){return f.localFamily||f.name}
 function renderGlyphs(f,weight,text,direction,tracking){
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),chars=Array.from(text);
  c.width=direction==='vertical'?240:1400;c.height=direction==='vertical'?1400:240;
  let size=80,gap=tracking;g.font=weight+' '+size+'px "'+family(f)+'", serif';
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
  if(direction==='vertical'){
   const total=chars.length*size+(chars.length-1)*gap,s=Math.min(1,(c.height-20)/Math.max(1,total));
   size*=s;gap*=s;g.font=weight+' '+size+'px "'+family(f)+'", serif';
   const height=chars.length*size+(chars.length-1)*gap;
   chars.forEach((ch,i)=>g.fillText(ch,c.width/2,(c.height-height)/2+size/2+i*(size+gap)));
  }else{
   if('letterSpacing' in g)g.letterSpacing=gap+'px';
   let width=g.measureText(text).width;
   if(!('letterSpacing' in g))width+=gap*Math.max(0,chars.length-1);
   const s=Math.min(1,(c.width-20)/Math.max(1,width));size*=s;gap*=s;
   g.font=weight+' '+size+'px "'+family(f)+'", serif';
   if('letterSpacing' in g){g.letterSpacing=gap+'px';g.fillText(text,c.width/2,c.height/2)}
   else{
    const widths=chars.map(ch=>g.measureText(ch).width),total=widths.reduce((a,b)=>a+b,0)+gap*(chars.length-1);
    let x=(c.width-total)/2;g.textAlign='left';
    chars.forEach((ch,i)=>{g.fillText(ch,x,c.height/2);x+=widths[i]+gap});
   }
  }
  const data=g.getImageData(0,0,c.width,c.height).data,mask=new Uint8Array(c.width*c.height);
  for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3]>90?1:0;
  return describe(mask,c.width,c.height);
 }
 function similarity(a,b){
  if(!a||!b)return 0;let intersection=0,union=0;
  for(let i=0;i<a.ink.length;i++){intersection+=Math.min(a.ink[i],b.ink[i]);union+=Math.max(a.ink[i],b.ink[i])}
  const shape=union?intersection/union:0,aspect=Math.exp(-Math.abs(Math.log(a.ratio/b.ratio)));
  const density=1-Math.min(1,Math.abs(a.density-b.density));
  return .75*shape+.15*aspect+.1*density;
 }
 function candidates(text,heavy){
  const han=/[\p{Script=Han}]/u.test(text),latin=/[\p{Script=Latin}]/u.test(text);
  const names=han?['Ma Shan Zheng','Liu Jian Mao Cao','Zhi Mang Xing','Long Cang','ZCOOL XiaoWei','Noto Serif SC','Noto Sans SC','ZCOOL QingKe HuangYou','ZCOOL KuaiLe','LXGW WenKai TC','Noto Serif TC','WDXL Lubrifont SC','Iansui','Chiron Sung HK']
   :latin?['Inter','Playfair Display','Bebas Neue','Cinzel','Oswald','Cormorant Garamond','Space Grotesk','Anton','Bodoni Moda','Cinzel Decorative','EB Garamond','Roboto Slab','Bangers','Dancing Script','Orbitron','Libre Baskerville']
   :[];
  const order=new Map(names.map((n,i)=>[n,i]));
  const eligible=FontCatalog.fonts.filter(f=>{
   if(han&&f.lang!=='中文'||!han&&latin&&f.lang!=='英文')return false;
   const c=FontCatalog.checkCoverage(f,text);return c.known&&!c.missing.length;
  }).sort((a,b)=>{
   const styleScore=f=>heavy?(f.style==='黑体'||f.style==='无衬线'||f.style==='艺术'?0:1):0;
   return styleScore(a)-styleScore(b)||(order.get(a.name)??999)-(order.get(b.name)??999)||a.name.localeCompare(b.name);
  });
  const limit=by('posterRange').value==='wide'?80:32;
  return [...(localFont?[localFont]:[]),...eligible.slice(0,limit)];
 }
 by('posterLocalFile').onchange=async()=>{
  const file=by('posterLocalFile').files[0];if(!file)return;
  try{
   const localFamily='GfiPosterLocal'+Date.now(),face=new FontFace(localFamily,await file.arrayBuffer());
   await face.load();document.fonts.add(face);if(localFont)document.fonts.delete(localFont.face);
   localFont={name:'本地字体 · '+file.name,localFamily,face,style:'本地字体'};
   by('posterLocalClear').hidden=false;invalidate();by('posterStatus').textContent='本地字体已加入候选，请核对实际字形与授权。';
  }catch{by('posterStatus').textContent='无法读取本地字体。'}
  finally{by('posterLocalFile').value=''}
 };
 by('posterLocalClear').onclick=()=>{
  if(localFont)document.fonts.delete(localFont.face);localFont=null;by('posterLocalClear').hidden=true;
  invalidate();by('posterStatus').textContent='本地字体已移除。';
 };
 async function exportLocal(r,text,color,direction){
  const c=document.createElement('canvas');c.width=1600;c.height=900;const g=c.getContext('2d'),chars=Array.from(text);
  let size=140;g.font=size+'px "'+family(r.f)+'"';
  const width=g.measureText(text).width+(chars.length-1)*r.tracking;
  const scale=Math.min(1,1400/Math.max(1,direction==='vertical'?size:width),740/Math.max(1,direction==='vertical'?chars.length*(size+r.tracking):size));
  size*=scale;const gap=r.tracking*scale;g.font=size+'px "'+family(r.f)+'"';g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
  if(direction==='vertical')chars.forEach((ch,i)=>g.fillText(ch,800,450+(i-(chars.length-1)/2)*(size+gap)));
  else{
   const widths=chars.map(ch=>g.measureText(ch).width),total=widths.reduce((a,b)=>a+b,0)+gap*(chars.length-1);
   let x=(1600-total)/2;g.textAlign='left';chars.forEach((ch,i)=>{g.fillText(ch,x,450);x+=widths[i]+gap});
  }
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)return;
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='local-title.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 by('posterMatch').onclick=async()=>{
  const text=by('posterTitle').value.trim();if(!image||!text){by('posterStatus').textContent='请先选择海报并输入框内剧名。';return}
  const version=++revision;by('posterResults').replaceChildren();by('posterAnalysis').textContent='';by('posterMatch').disabled=true;
  by('posterStatus').textContent='正在分析框选区域…';
  try{
   const a=analyzePixels(by('posterTone').value);
   const direction=by('posterDirection').value==='auto'?(a.desc.ratio<.8&&Array.from(text).length>1?'vertical':'horizontal'):by('posterDirection').value;
   const [x0,y0,x1,y1]=a.desc.bounds,glyphHeight=direction==='vertical'?(y1-y0+1)/Math.max(1,Array.from(text).length):y1-y0+1;
   const strokeRatio=a.stroke/Math.max(1,glyphHeight),heavy=strokeRatio>.1,weight=heavy?700:strokeRatio<.055?300:400;
   const list=candidates(text,heavy),results=[];
   if(!list.length)throw Error('字体库中没有完整覆盖输入文字的候选字体。');
   by('posterAnalysis').textContent='估计方向 '+(direction==='vertical'?'竖排':'横排')+' · 笔画倾向 '+(heavy?'偏粗':weight===300?'偏细':'适中')+' · 文字色 '+a.color+' · 背景色 '+a.background+'。';
   for(let i=0;i<list.length;i+=3){
    if(version!==revision)return;
    const batch=await Promise.all(list.slice(i,i+3).map(async f=>{
     try{
      const w=f.localFamily?400:fontWeightFor(f,weight);if(!f.localFamily)await loadFont(f,w);
      const faces=await document.fonts.load(w+' 80px "'+family(f)+'"',text);if(!faces.length)return null;
      let best=null;
      for(const tracking of [-2,0,4,8,12]){
       const desc=renderGlyphs(f,w,text,direction,tracking),score=similarity(a.desc,desc);
       if(!best||score>best.score)best={f,weight:w,tracking,score};
      }
      return best;
     }catch{return null}
    }));
    results.push(...batch.filter(Boolean));by('posterStatus').textContent='正在比较 '+Math.min(i+3,list.length)+' / '+list.length+' 款字体…';
   }
   if(version!==revision)return;
   results.sort((a,b)=>b.score-a.score);
   if(!results.length)throw Error('候选字体加载失败，请检查网络。');
   for(const r of results.slice(0,4)){
    if(version!==revision)return;
    const weights=r.f.localFamily?[400]:(window.GfiFontWeights?.[r.f.name]||[400]);
    for(const w of weights.filter(w=>w!==r.weight).sort((a,b)=>Math.abs(a-r.weight)-Math.abs(b-r.weight)).slice(0,2)){
     try{
      if(!r.f.localFamily)await loadFont(r.f,w);
      const faces=await document.fonts.load(w+' 80px "'+family(r.f)+'"',text);if(!faces.length)continue;
      for(const tracking of [-2,0,4,8,12]){
       const score=similarity(a.desc,renderGlyphs(r.f,w,text,direction,tracking));
       if(score>r.score){r.weight=w;r.tracking=tracking;r.score=score}
      }
     }catch{}
    }
   }
   results.sort((a,b)=>b.score-a.score);
   for(const r of results.slice(0,6)){
    const card=el('article',undefined,'card posterResult'),stage=el('div',text,'posterResultStage');
    stage.style.fontFamily='"'+family(r.f)+'",serif';stage.style.fontWeight=String(r.weight);stage.style.color=a.color;stage.style.backgroundColor=a.background;
    stage.style.letterSpacing=r.tracking+'px';if(direction==='vertical')stage.style.writingMode='vertical-rl';
    const body=el('div',undefined,'screenBody');
    body.append(el('strong',r.f.name),el('p','轮廓匹配参考 '+Math.round(r.score*100)+' / 100 · 字重 '+r.weight+' · 字距 '+r.tracking+' px','rightsAlt'));
    const button=el('button',r.f.localFamily?'导出本地字体 PNG':'应用到编辑器');button.onclick=()=>r.f.localFamily?exportLocal(r,by('posterOutput').value.trim()||text,a.color,direction):openEditor(r.f,{
     text:by('posterOutput').value.trim()||text,color:a.color,x:50,y:50,weight:r.weight,tracking:r.tracking,direction
    });
    body.append(button);
    if(!r.f.localFamily&&ScreenPosterMatches.canSave(text)){
     const save=el('button','保存到关联作品');save.onclick=()=>ScreenPosterMatches.save(r,text,a,direction);body.append(save);
    }
    card.append(stage,body);by('posterResults').append(card);
   }
   by('posterStatus').textContent='匹配完成。分数仅表示框选区域的轮廓近似，请逐字比较。';
  }catch(e){if(version===revision)by('posterStatus').textContent=e.message||'分析失败，请调整框选范围。'}
  finally{if(version===revision)by('posterMatch').disabled=!image}
 };
})();

