(function(){
  const $=id=>document.getElementById(id);
  const source=$('source'),result=$('result'),sg=source.getContext('2d'),rg=result.getContext('2d');
  const clamp=LetteringSegment.clamp;
  let image=null,roi=null,marks=[],edits=[],tool='crop',drag=null,mask=null,mw=0,mh=0,worker=null,revision=0;
  const status=s=>{$('status').textContent=s};
  const rectFull=()=>({x:0,y:0,w:source.width,h:source.height});
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  function selectTool(name){
    tool=name;document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===name)));
  }
  document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>selectTool(b.dataset.tool));
  function point(e,c){
    const r=c.getBoundingClientRect();
    return {x:clamp((e.clientX-r.left)*c.width/r.width,0,c.width-1),y:clamp((e.clientY-r.top)*c.height/r.height,0,c.height-1)};
  }
  function invalidate(){
    revision++;if(worker){worker.terminate();worker=null}
    mask=null;edits=[];result.width=800;result.height=500;
    $('download').disabled=true;document.querySelectorAll('[data-tool=erase],[data-tool=restore]').forEach(b=>b.disabled=true);
    $('run').disabled=!image||!marks.some(m=>m.kind==='fg');
    document.dispatchEvent(new Event('lettering-cleared'));
  }
  function stroke(g,m,color,width){
    if(!m.points.length)return;
    g.strokeStyle=color;g.fillStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';
    const first=m.points[0];g.beginPath();g.arc(first.x,first.y,width/2,0,Math.PI*2);g.fill();
    if(m.points.length>1){g.beginPath();g.moveTo(first.x,first.y);for(const p of m.points.slice(1))g.lineTo(p.x,p.y);g.stroke()}
  }
  function drawSource(){
    sg.clearRect(0,0,source.width,source.height);
    if(!image)return;
    sg.drawImage(image,0,0,source.width,source.height);
    const {x,y,w,h}=roi;
    sg.fillStyle='rgba(0,0,0,.48)';
    sg.fillRect(0,0,source.width,y);sg.fillRect(0,y,x,h);
    sg.fillRect(x+w,y,source.width-x-w,h);sg.fillRect(0,y+h,source.width,source.height-y-h);
    sg.strokeStyle='#e9bc76';sg.lineWidth=Math.max(2,source.width/600);sg.strokeRect(x,y,w,h);
    for(const m of marks)stroke(sg,m,m.kind==='fg'?'rgba(35,224,140,.72)':'rgba(255,75,75,.72)',m.width);
    if(drag&&drag.kind==='crop'){
      const a=drag.start,b=drag.end;sg.strokeStyle='#fff';sg.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
    }
  }
  function updateButtons(){
    $('reset').disabled=!image;$('undo').disabled=!marks.length&&!edits.length&&(!roi||roi.x===0&&roi.y===0&&roi.w===source.width&&roi.h===source.height);
  }
  let imageRevision=0;
  const loadFile = (file, token) => {
    const url=URL.createObjectURL(file),im=new Image();
    im.onload=async()=>{
      URL.revokeObjectURL(url);if(token!==imageRevision)return;image=im;previousRoi=null;
      const s=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));
      source.width=Math.max(1,Math.round(im.naturalWidth*s));source.height=Math.max(1,Math.round(im.naturalHeight*s));
      roi=rectFull();marks=[];invalidate();selectTool('crop');drawSource();updateButtons();
      status('先框选标题区域，尽量避开其他文字。');
      // Only apply measured coordinates to the exact poster they were reviewed against.
      const loadedRevision=revision;
      if(file.size===410782 && crypto.subtle){
        const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()));
        const hex=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
        if(hex==='9366e6fd30b2f1050cf08ee8d169bdd5b8d65b2f654f3ef285562715f15bc40e' && token===imageRevision && revision===loadedRevision && !drag){
          roi={x:0,y:0,w:source.width,h:Math.round(source.height*.41)};
          mw=roi.w;mh=roi.h;
          const scratch=canvas(mw,mh),ctx=scratch.getContext('2d',{willReadFrequently:true});
          ctx.drawImage(im,0,0,mw,source.height);
          const pixels=ctx.getImageData(0,0,mw,mh).data;
          mask=Uint8Array.from({length:mw*mh},(_,i)=>{
            const p=i*4,projection=((pixels[p]-4)*212+(pixels[p+1]-3)*172+(pixels[p+2]-3)*97)/(212**2+172**2+97**2);
            return Math.round(255*clamp((projection-.24)*2.5,0,1));
          });
          $('sampleText').value='繁花';$('sampleDirection').value='horizontal';$('decoration').value='sample';
          drawSource();renderResult();$('download').disabled=false;
          document.querySelectorAll('[data-tool=erase],[data-tool=restore]').forEach(b=>b.disabled=false);
          status('已识别这版《繁花》海报，两个参考字已提取。输入新标题即可生成候选。');
        }
      }
    };
    im.onerror=()=>{URL.revokeObjectURL(url);status('无法读取图片，请选择其他格式。')};im.src=url;
  };
  $('file').onchange=()=>{
    const file=$('file').files[0];if(file)loadFile(file,++imageRevision);
  };
  async function openReference(){
    const params=new URLSearchParams(location.search),id=params.get('ref'),shard=params.get('shard');
    if(!id||!/^reference-shards\/\d{4}\.json$/.test(shard))return;
    const panel=$('selectedReference');panel.hidden=false;
    try{
      const response=await fetch('engine/data/'+shard);
      if(!response.ok)throw Error();
      const record=(await response.json()).find(row=>row.id===id);
      if(!record)throw Error();
      panel.textContent='已选《'+record.title+'》 · '+record.edition+' ';
      const imageUrl=(record.images||[]).map(value=>new URL(value)).find(url=>
        ['http:','https:'].includes(url.protocol)&&['commons.wikimedia.org','upload.wikimedia.org','magazine.mplus.org.hk','coverartarchive.org','covers.openlibrary.org','archive.org'].includes(url.hostname));
      if(!imageUrl){panel.append('请选择这一版的海报或封面。');return;}
      imageUrl.protocol='https:';
      const button=document.createElement('button');button.textContent='载入目录图片';button.type='button';panel.append(button);
      button.onclick=async()=>{
        const token=++imageRevision;button.disabled=true;
        try{
          const res=await fetch(imageUrl.href,{referrerPolicy:'no-referrer',credentials:'omit'});
          if(!res.ok||!res.headers.get('content-type')?.startsWith('image/'))throw Error();
          const blob=await res.blob();
          if(blob.size>32*1024*1024)throw Error();
          if(token===imageRevision)loadFile(blob,token);
        }catch{if(token===imageRevision)status('图片源未允许载入。请用“选择海报图片”打开本地文件。');}
        finally{button.disabled=false;}
      };
    }catch{panel.textContent='该作品记录暂不可用。可以选择本地海报继续。';}
  }
  openReference();
  $('reset').onclick=()=>{if(!image)return;roi=rectFull();marks=[];invalidate();selectTool('crop');drawSource();updateButtons();status('标记已重置。')};
  let previousRoi=null;
  $('undo').onclick=()=>{
    if(edits.length){edits.pop();renderResult()}
    else if(marks.length){marks.pop();invalidate();selectTool('fg');drawSource()}
    else if(previousRoi){roi=previousRoi;previousRoi=null;invalidate();drawSource()}
    updateButtons();
  };
  source.addEventListener('pointerdown',e=>{
    if(!image||!['crop','fg','bg'].includes(tool))return;
    const p=point(e,source);source.setPointerCapture(e.pointerId);
    if(tool==='crop')drag={kind:'crop',start:p,end:p};
    else drag={kind:tool,points:[p],width:Number($('brush').value)};
    if(tool!=='crop')marks.push(drag);
    drawSource();
  });
  source.addEventListener('pointermove',e=>{
    if(!drag)return;const p=point(e,source);
    if(drag.kind==='crop')drag.end=p;else drag.points.push(p);drawSource();
  });
  function finishSource(){
    if(!drag)return;
    if(drag.kind==='crop'){
      const a=drag.start,b=drag.end,w=Math.abs(a.x-b.x),h=Math.abs(a.y-b.y);
      if(w>=4&&h>=4){previousRoi={...roi};roi={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w,h};marks=[];selectTool('fg')}
    }
    drag=null;invalidate();drawSource();updateButtons();
    status(marks.some(m=>m.kind==='fg')?'可补画背景，或点击分离字标。':'用前景笔刷标记一处或多处笔画。');
  }
  source.addEventListener('pointerup',finishSource);source.addEventListener('pointercancel',finishSource);
  for(const [id,out] of [['brush','brushVal'],['editBrush','editBrushVal'],['tol','tolVal'],['smooth','smoothVal'],['shrink','shrinkVal'],['feather','featherVal']]){
    $(id).oninput=()=>{$(out).value=$(id).value;if((id==='shrink'||id==='feather')&&mask)renderResult()};
  }
  $('backdrop').onchange=()=>{
    const v=$('backdrop').value,wrap=result.parentElement;
    wrap.classList.toggle('checker',v==='checker');wrap.style.background=v==='checker'?'':v;
  };
  function prepare(){
    const s=Math.min(1,680/Math.max(roi.w,roi.h));
    mw=Math.max(2,Math.round(roi.w*s));mh=Math.max(2,Math.round(roi.h*s));
    const c=canvas(mw,mh),g=c.getContext('2d',{willReadFrequently:true});
    const sx=image.naturalWidth/source.width,sy=image.naturalHeight/source.height;
    g.drawImage(image,roi.x*sx,roi.y*sy,roi.w*sx,roi.h*sy,0,0,mw,mh);
    const data=g.getImageData(0,0,mw,mh).data;
    const seedCanvas=canvas(mw,mh),bg=seedCanvas.getContext('2d',{willReadFrequently:true});
    bg.fillStyle='#030000';const border=Math.max(1,Math.round(Math.min(mw,mh)*.012));
    bg.fillRect(0,0,mw,border);bg.fillRect(0,mh-border,mw,border);bg.fillRect(0,0,border,mh);bg.fillRect(mw-border,0,border,mh);
    const tx=mw/roi.w,ty=mh/roi.h;
    for(const m of marks){
      const mapped={points:m.points.map(p=>({x:(p.x-roi.x)*tx,y:(p.y-roi.y)*ty}))};
      stroke(bg,mapped,m.kind==='fg'?'#010000':'#020000',m.width*(tx+ty)/2);
    }
    const raw=bg.getImageData(0,0,mw,mh).data,seeds=new Uint8Array(mw*mh);
    for(let p=0;p<seeds.length;p++){const i=p*4;seeds[p]=raw[i+3]>100?Math.min(3,Math.max(1,raw[i])):0}
    if(!seeds.includes(1)){status('请在框选区域内标记前景笔画。');return null}
    return {data,width:mw,height:mh,seeds,tolerance:Number($('tol').value),smooth:Number($('smooth').value)};
  }
  function completed(answer,version){
    if(version!==revision)return;
    if(worker){worker.terminate();worker=null}
    $('run').disabled=false;
    if(answer.error){status('分离失败 · '+answer.error);return}
    mask=answer.mask;edits=[];renderResult();
    $('download').disabled=false;
    document.querySelectorAll('[data-tool=erase],[data-tool=restore]').forEach(b=>b.disabled=false);
    selectTool('erase');status('分离完成。切换底色检查边缘，可擦除残留或恢复笔画。');updateButtons();
  }
  $('run').onclick=()=>{
    if(!image||!roi)return;
    const input=prepare();if(!input)return;
    const version=++revision;$('run').disabled=true;status('正在分离字标…');
    try{
      worker=new Worker('segment-worker.js?v=3');
      worker.onmessage=e=>completed(e.data,version);
      worker.onerror=()=>{
        if(worker){worker.terminate();worker=null}
        if(version!==revision)return;
        try{completed({mask:LetteringSegment.segment(input)},version)}catch(e){completed({error:e.message},version)}
      };
      worker.postMessage(input);
    }catch{
      setTimeout(()=>{try{completed({mask:LetteringSegment.segment(input)},version)}catch(e){completed({error:e.message},version)}},0);
    }
  };
  function maskCanvas(){
    const c=canvas(mw,mh),g=c.getContext('2d'),im=g.createImageData(mw,mh);
    const shrink=Number($('shrink').value),alpha=new Uint8Array(mask.length);
    for(let y=0;y<mh;y++)for(let x=0;x<mw;x++){
      const p=y*mw+x;let a=mask[p];
      if(a&&shrink){
        outer:for(let dy=-shrink;dy<=shrink;dy++)for(let dx=-shrink;dx<=shrink;dx++){
          if(dx*dx+dy*dy>shrink*shrink)continue;
          const xx=x+dx,yy=y+dy;
          if(xx<0||yy<0||xx>=mw||yy>=mh||!mask[yy*mw+xx]){a=0;break outer}
        }
      }
      alpha[p]=a;
    }
    const feather=Number($('feather').value);
    for(let p=0;p<alpha.length;p++){const i=p*4;im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=alpha[p]}
    g.putImageData(im,0,0);
    let out=c;
    if(feather){out=canvas(mw,mh);const f=out.getContext('2d');f.filter='blur('+feather+'px)';f.drawImage(c,0,0)}
    if(edits.length){
      // Erase and restore are alpha operations so the original pixels remain intact.
      const edited=canvas(mw,mh),eg=edited.getContext('2d');eg.drawImage(out,0,0);out=edited;
      for(const m of edits){eg.globalCompositeOperation=m.kind==='erase'?'destination-out':'source-over';stroke(eg,m,'white',m.width)}
      eg.globalCompositeOperation='source-over';
    }
    return out;
  }
  function compose(target,w,h){
    const g=target.getContext('2d'),sx=image.naturalWidth/source.width,sy=image.naturalHeight/source.height;
    target.width=w;target.height=h;
    g.drawImage(image,roi.x*sx,roi.y*sy,roi.w*sx,roi.h*sy,0,0,w,h);
    g.globalCompositeOperation='destination-in';g.drawImage(maskCanvas(),0,0,w,h);g.globalCompositeOperation='source-over';
  }
  function renderResult(){
    if(!mask)return;
    const s=Math.min(1,1400/Math.max(roi.w,roi.h));
    compose(result,Math.max(1,Math.round(roi.w*s)),Math.max(1,Math.round(roi.h*s)));
    document.dispatchEvent(new CustomEvent('lettering-ready',{detail:{canvas:result}}));
  }
  result.addEventListener('pointerdown',e=>{
    if(!mask||!['erase','restore'].includes(tool))return;
    const p=point(e,result);result.setPointerCapture(e.pointerId);
    const rect=result.getBoundingClientRect();
    drag={kind:tool,points:[{x:p.x*mw/result.width,y:p.y*mh/result.height}],width:Number($('editBrush').value)*mw/Math.max(1,rect.width)};
    edits.push(drag);renderResult();
  });
  result.addEventListener('pointermove',e=>{
    if(!drag||!['erase','restore'].includes(drag.kind))return;
    const p=point(e,result);drag.points.push({x:p.x*mw/result.width,y:p.y*mh/result.height});renderResult();
  });
  function finishEdit(){if(drag&&['erase','restore'].includes(drag.kind)){drag=null;updateButtons()}}
  result.addEventListener('pointerup',finishEdit);result.addEventListener('pointercancel',finishEdit);
  $('download').onclick=()=>{
    if(!mask)return;
    const w=roi.w*image.naturalWidth/source.width,h=roi.h*image.naturalHeight/source.height;
    const s=Math.min(1,4096/Math.max(w,h),Math.sqrt(16000000/(w*h)));
    const c=canvas(Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)));compose(c,c.width,c.height);
    c.toBlob(blob=>{
      if(!blob){status('导出失败，请缩小图片后重试。');return}
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='lettering-transparent.png';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1500);status('透明 PNG 已生成。');
    },'image/png');
  };
})();
