(function () {
  const by = id => document.getElementById(id);
  const source = by('inkSource'), preview = by('inkPreview'), texture = by('inkTexture');
  const sg = source.getContext('2d', {willReadFrequently:true});
  const pg = preview.getContext('2d');
  let pixels = null, sample = null, edits = null, mask = null, selected = 0;
  let painting = false, last = null, renderVersion = 0, frame = 0, linkedAtCrop=null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const status = message => { by('inkStatus').textContent = message; };
  function syncSave(){
    const work=ScreenPosterMatches.current();
    by('inkSaveWork').disabled=!selected||!work||work.id!==linkedAtCrop;
  }
  document.addEventListener('screen-poster-link-changed',syncSave);
  function hsv(r,g,b) {
    const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min;
    let h=0;
    if(d) h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;
    return [(h*60+360)%360,max?d/max:0,max/255];
  }
  function clearResult() {
    renderVersion++; by('inkExport').disabled=true;
    texture.width=1; texture.height=1;
  }
  function reset() {
    sample=null; selected=0; edits=pixels?new Int8Array(source.width*source.height):null;
    mask=null; clearResult(); by('inkDownload').disabled=true; by('inkRender').disabled=true;syncSave();
    if(pixels) pg.clearRect(0,0,preview.width,preview.height);
  }
  function update() {
    if(!pixels || !sample) return;
    const w=source.width,h=source.height, out=pg.createImageData(w,h);
    const tolerance=Number(by('inkTolerance').value)/100;
    const floor=Number(by('inkFloor').value)/100;
    const mode=by('inkMode').value;
    mask=new Uint8Array(w*h); selected=0;
    for(let p=0;p<w*h;p++){
      const i=p*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      const [hue,s,v]=hsv(r,g,b);
      const hd=Math.min(Math.abs(hue-sample[0]),360-Math.abs(hue-sample[0]))/180;
      const lum=(.2126*r+.7152*g+.0722*b)/255;
      const refLum=(.2126*sample[3]+.7152*sample[4]+.0722*sample[5])/255;
      let distance;
      if(mode==='light'||mode==='dark') distance=Math.abs(lum-refLum);
      else if(sample[1]<.16) distance=Math.max(s,Math.abs(v-sample[2]));
      else distance=Math.max(hd,Math.abs(s-sample[1])*.35);
      let alpha=distance<=tolerance && (mode!=='color'||v>=floor) ? 255 : 0;
      if(edits[p]===-1)alpha=0;
      if(edits[p]===1)alpha=pixels[i+3];
      if(!alpha)continue;
      mask[p]=1;selected++;
      out.data[i]=r;out.data[i+1]=g;out.data[i+2]=b;out.data[i+3]=alpha;
    }
    pg.putImageData(out,0,0);
    by('inkDownload').disabled=!selected; by('inkRender').disabled=!selected;syncSave();
    clearResult();
    status(selected?'已提取 '+Math.round(selected/(w*h)*100)+'% 的框选区域。检查预览，必要时调整容差或擦除背景。':'未选中笔画，请重新取色或调整容差。');
  }
  function schedule(){
    if(frame)cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{frame=0;update()});
  }
  function autoSample(){
    if(!pixels)return;
    const bins=Array.from({length:36},()=>({weight:0,r:0,g:0,b:0}));
    let best=null,brightness=0;
    for(let i=0;i<pixels.length;i+=16){
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2], [h,s,v]=hsv(r,g,b);
      if(v>brightness){brightness=v;best=[r,g,b]}
      if(s<.3||v<.18)continue;
      const bin=bins[Math.floor(h/10)%36],weight=s*v*v;
      bin.weight+=weight;bin.r+=r*weight;bin.g+=g*weight;bin.b+=b*weight;
    }
    const bin=bins.reduce((a,b)=>a.weight>b.weight?a:b);
    const rgb=bin.weight?[bin.r/bin.weight,bin.g/bin.weight,bin.b/bin.weight]:best;
    if(!rgb){status('无法自动取色，请点击笔画。');return}
    by('inkMode').value='color';by('inkBrushMode').value='sample';
    sample=[...hsv(...rgb),...rgb];edits.fill(0);update();
  }
  document.addEventListener('poster-crop-changed',e=>{
    const {image,box}=e.detail;
    const sw=image.naturalWidth*box.w,sh=image.naturalHeight*box.h;
    const scale=Math.min(1,1600/Math.max(sw,sh));
    source.width=preview.width=Math.max(1,Math.round(sw*scale));
    source.height=preview.height=Math.max(1,Math.round(sh*scale));
    sg.drawImage(image,image.naturalWidth*box.x,image.naturalHeight*box.y,sw,sh,0,0,source.width,source.height);
    pixels=sg.getImageData(0,0,source.width,source.height).data;
    linkedAtCrop=ScreenPosterMatches.current()?.id||null;reset();autoSample();
    if(!by('inkText').value)by('inkText').value=by('posterTitle').value;
  });
  document.addEventListener('poster-crop-cleared',()=>{
    pixels=null;linkedAtCrop=null;reset();source.width=preview.width=1;source.height=preview.height=1;
    status('请先选择海报并框选标题。');
  });
  function point(e){
    const r=source.getBoundingClientRect();
    return [clamp((e.clientX-r.left)*source.width/r.width,0,source.width-1),
      clamp((e.clientY-r.top)*source.height/r.height,0,source.height-1)];
  }
  function brush(x,y,mode){
    const rect=source.getBoundingClientRect();
    const radius=Number(by('inkBrush').value)*source.width/Math.max(1,rect.width)/2;
    const w=source.width,h=source.height;
    for(let yy=Math.max(0,Math.floor(y-radius));yy<Math.min(h,Math.ceil(y+radius));yy++)
      for(let xx=Math.max(0,Math.floor(x-radius));xx<Math.min(w,Math.ceil(x+radius));xx++)
        if((xx-x)**2+(yy-y)**2<=radius**2)edits[yy*w+xx]=mode==='erase'?-1:1;
  }
  source.addEventListener('pointerdown',e=>{
    if(!pixels)return;
    const [x,y]=point(e), mode=by('inkBrushMode').value;
    if(mode==='sample'){
      const i=(Math.floor(y)*source.width+Math.floor(x))*4;
      const [r,g,b]=pixels.slice(i,i+3);sample=[...hsv(r,g,b),r,g,b];
      edits.fill(0);update();return;
    }
    if(!sample){status('请先选择点击取色，再点击笔画。');return}
    painting=true;last=[x,y];source.setPointerCapture(e.pointerId);brush(x,y,mode);schedule();
  });
  source.addEventListener('pointermove',e=>{
    if(!painting)return;
    const p=point(e),dx=p[0]-last[0],dy=p[1]-last[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let k=1;k<=n;k++)brush(last[0]+dx*k/n,last[1]+dy*k/n,by('inkBrushMode').value);
    last=p;schedule();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    source.addEventListener(name,()=>{painting=false;last=null});
  for(const [id,out] of [['inkTolerance','inkToleranceValue'],['inkFloor','inkFloorValue'],['inkBrush','inkBrushValue']])
    by(id).addEventListener('input',()=>{by(out).value=by(id).value;if(id!=='inkBrush')schedule()});
  by('inkMode').onchange=()=>{if(sample)update()};
  by('inkAuto').onclick=autoSample;
  by('inkReset').onclick=()=>{reset();status(pixels?'已重置，请自动取色或点击笔画。':'请先选择海报。')};
  function trimCanvas(c){
    const g=c.getContext('2d',{willReadFrequently:true}),w=c.width,h=c.height;
    const d=g.getImageData(0,0,w,h).data;
    let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]){
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    if(x1<0)return null;
    const out=document.createElement('canvas');out.width=x1-x0+1;out.height=y1-y0+1;
    out.getContext('2d').drawImage(c,x0,y0,out.width,out.height,0,0,out.width,out.height);return out;
  }
  function download(c,name){
    c.toBlob(blob=>{
      if(!blob){status('无法导出 PNG。');return}
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    },'image/png');
  }
  by('inkDownload').onclick=()=>{const c=trimCanvas(preview);if(c)download(c,'poster-lettering.png')};
  by('inkSaveWork').onclick=async()=>{
    const work=ScreenPosterMatches.current(),c=trimCanvas(preview);
    if(!work||work.id!==linkedAtCrop||!c)return;
    if(ScreenInkStore.has(work.id)&&!confirm('替换这部作品保存在本机的字标图片？'))return;
    try{
      const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
      if(!blob)throw Error();
      await ScreenInkStore.save(work.id,blob,by('posterVersion').value.trim());
      status('已保存到本机作品卡片 · '+work.title+'。图片不会上传。');
    }catch{status('本机存储失败，请下载 PNG 备份。')}
  };
  const fonts=FontCatalog.fonts;
  for(let i=0;i<fonts.length;i++){
    const o=document.createElement('option');o.value=String(i);o.textContent=fonts[i].name+' · '+fonts[i].lang;
    by('inkFont').append(o);
  }
  const initial=fonts.findIndex(f=>f.name==='Ma Shan Zheng');if(initial>=0)by('inkFont').value=String(initial);
  for(const id of ['inkText','inkFont','inkDirection'])by(id).addEventListener('input',clearResult);
  by('inkRender').onclick=async()=>{
    const text=by('inkText').value.trim(),f=fonts[Number(by('inkFont').value)];
    if(!text||!f||!selected){status('请填写新标题并先提取笔画。');return}
    const coverage=FontCatalog.checkCoverage(f,text);
    if(coverage.known&&coverage.missing.length){status('基础字体缺少部分字符，请更换字体。');return}
    const version=++renderVersion;
    by('inkExport').disabled=true;status('正在加载基础字体…');
    try{
      await loadFont(f);
      const faces=await document.fonts.load('400 100px "'+f.name+'"',text);
      if(!faces.length)throw Error('字体加载失败，请检查网络。');
      if(version!==renderVersion)return;
      const vertical=by('inkDirection').value==='vertical',chars=Array.from(text);
      const glyph=document.createElement('canvas');glyph.width=2400;glyph.height=2400;
      const g=glyph.getContext('2d');let size=160;
      g.font=size+'px "'+f.name+'",serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
      const span=vertical?chars.length*size:g.measureText(text).width;
      size*=Math.min(1,2200/Math.max(1,span));g.font=size+'px "'+f.name+'",serif';
      if(vertical)chars.forEach((ch,i)=>g.fillText(ch,1200,1200+(i-(chars.length-1)/2)*size));
      else g.fillText(text,1200,1200);
      const trimmed=trimCanvas(glyph);if(!trimmed)throw Error('标题渲染失败。');
      const gd=trimmed.getContext('2d').getImageData(0,0,trimmed.width,trimmed.height);
      const ink=pg.getImageData(0,0,preview.width,preview.height).data, palette=[];
      for(let i=0;i<ink.length;i+=4)if(ink[i+3]>0&&palette.length<65536&&((i/4)%7===0))
        palette.push([ink[i],ink[i+1],ink[i+2]]);
      if(!palette.length)throw Error('没有可用的纹理像素，请重新取色。');
      for(let y=0;y<trimmed.height;y++)for(let x=0;x<trimmed.width;x++){
        const i=(y*trimmed.width+x)*4;if(!gd.data[i+3])continue;
        const hash=(Math.imul(x+17,73856093)^Math.imul(y+31,19349663))>>>0;
        const rgb=palette[hash%palette.length];gd.data[i]=rgb[0];gd.data[i+1]=rgb[1];gd.data[i+2]=rgb[2];
      }
      texture.width=trimmed.width;texture.height=trimmed.height;
      texture.getContext('2d').putImageData(gd,0,0);by('inkExport').disabled=false;
      status('纹理标题已生成。字形来自基础字体，颜色纹理来自当前提取区域。');
    }catch(e){if(version===renderVersion)status(e.message||'生成失败。')}
  };
  by('inkExport').onclick=()=>download(texture,'textured-title.png');
})();
